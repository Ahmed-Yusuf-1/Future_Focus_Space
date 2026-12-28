#!/usr/bin/env node
/**
 * Staged review gate for Focus Space.
 *
 *   npm run review:quick   secrets + change scan            (pre-commit hook)
 *   npm run review         quick + lint, types, tests       (pre-push hook, CI)
 *   npm run review:full    review + Expo checks, bundle     (before opening a PR)
 *
 * Cheap stages run first and stop the run when they fail. The machine stages
 * only clear the ground: REVIEW.md describes the reading pass that follows.
 * Secret values are never printed, only the file and line they were found on.
 */
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  RATCHET, checkAddedLine, findSecrets, findSecretsInLog, findTestOnlySettings, isForbiddenFile, isSource, isTest, parseAddedLines, parseEnvText,
} from './review-rules.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASELINE_FILE = path.join(ROOT, 'scripts', 'review-baseline.json');
const args = new Set(process.argv.slice(2));
const LEVEL = args.has('--full') ? 'full' : args.has('--quick') ? 'quick' : 'standard';
const LARGE_CHANGE_LINES = 600;

const git = (...gitArgs) =>
  execFileSync('git', gitArgs, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
const gitLines = (...gitArgs) => git(...gitArgs).split('\n').map((line) => line.trim()).filter(Boolean);
const tryGit = (...gitArgs) => {
  try {
    return git(...gitArgs).trim();
  } catch {
    return '';
  }
};

// ---------------------------------------------------------------------------
// Secrets
// ---------------------------------------------------------------------------

const BINARY = /\.(png|jpe?g|webp|gif|ico|ttf|otf|mp3|wav|jar|keystore|jks|aab|apk)$/i;

function parseEnvFile(relativePath) {
  const file = path.join(ROOT, relativePath);
  return existsSync(file) ? parseEnvText(readFileSync(file, 'utf8')) : [];
}

/** The backend's own settings, and secrets that were put on this machine for the emulators. */
const serverSecrets = () =>
  ['functions/.env', 'functions/.secret.local'].flatMap(parseEnvFile).filter(({ name }) => !name.startsWith('EXPO_PUBLIC_'));

/** Real values from this machine's ignored env files, so an exact copy is caught whatever its shape. */
function localSecretValues() {
  const server = serverSecrets();
  const client = parseEnvFile('.env').filter(({ name }) => /KEY|TOKEN|SECRET|PASSWORD/.test(name));
  return [...server, ...client].filter(({ value }) => value.length >= 16);
}

function secretStage() {
  const exactValues = localSecretValues();
  const files = [...new Set([...gitLines('ls-files'), ...gitLines('ls-files', '--others', '--exclude-standard')])];
  const staged = gitLines('diff', '--cached', '--name-only', '--diff-filter=ACMR');
  const problems = [];

  for (const file of new Set([...files, ...staged])) {
    if (isForbiddenFile(file)) problems.push(`${file} must never be committed`);
  }

  for (const file of files) {
    const absolute = path.join(ROOT, file);
    if (BINARY.test(file) || !existsSync(absolute) || !statSync(absolute).isFile()) continue;
    problems.push(...findSecrets(readFileSync(absolute, 'utf8'), file, exactValues));
  }

  // The staged copy can differ from the working copy.
  for (const file of staged) {
    if (!BINARY.test(file)) problems.push(...findSecrets(git('show', `:${file}`), `${file} (staged)`, exactValues));
  }

  // Plain git(), not tryGit(): if this cannot be read, the stage must fail rather than pass.
  const unpushed = git('log', 'HEAD', '--not', '--remotes', '-p', '--format=commit %h', '--', '.', ':!*package-lock.json');
  problems.push(...findSecretsInLog(unpushed, exactValues));

  for (const example of files.filter((file) => /\.env\.example$/.test(file))) {
    for (const { name, value } of parseEnvFile(example)) {
      if (value) problems.push(`${example} has a value for ${name}; example files must stay empty`);
    }
  }

  // Ignored env files too: they are what a local store build is made from.
  const buildSettings = readdirSync(ROOT).filter((name) => /^(\.env.*|eas\.json)$/.test(name));
  for (const name of buildSettings) {
    problems.push(...findTestOnlySettings(readFileSync(path.join(ROOT, name), 'utf8'), name));
  }

  return { errors: [...new Set(problems)], note: `${files.length} files, ${exactValues.length} local values checked` };
}

// ---------------------------------------------------------------------------
// Change scan and quality ratchet
// ---------------------------------------------------------------------------

function changeBase() {
  const mergeBase = tryGit('merge-base', 'HEAD', 'origin/main');
  return mergeBase || 'HEAD';
}

function addedLines(base) {
  const diff = git('diff', '--unified=0', base, '--', '*.ts', '*.tsx', '*.js', '*.mjs', '*.rules', '*.json', '*.md', ':!*package-lock.json');
  return parseAddedLines(diff);
}

function changeStage() {
  const base = changeBase();
  const added = addedLines(base);
  const errors = [];
  const warnings = [];

  for (const addedLine of added) {
    const result = checkAddedLine(addedLine);
    errors.push(...result.errors);
    warnings.push(...result.warnings);
  }

  const changed = [
    ...new Set([...gitLines('diff', '--name-only', base), ...gitLines('ls-files', '--others', '--exclude-standard')]),
  ];
  const logicChanged = changed.filter((file) => isSource(file) && !isTest(file) && !/^app\//.test(file));
  if (logicChanged.length > 0 && !changed.some((file) => isTest(file) && !file.startsWith('scripts/'))) {
    warnings.push(`logic changed without a test: ${logicChanged.slice(0, 5).join(', ')}`);
  }
  if (changed.some((file) => /\.rules$|^firestore\.indexes/.test(file))) warnings.push('rules changed: run npm run test:server, and note that rules need their own deploy');
  if (changed.some((file) => file.startsWith('functions/src/'))) warnings.push('backend changed: it needs its own deploy, and old app versions still call it');

  const sourceLines = added.filter(({ file }) => isSource(file)).length;
  if (sourceLines > LARGE_CHANGE_LINES) {
    warnings.push(`${sourceLines} added source lines: review it in slices, or split the PR`);
  }

  return { errors, warnings, note: `${changed.length} files changed since origin/main` };
}

function measureDebt() {
  const totals = Object.fromEntries(Object.keys(RATCHET).map((name) => [name, 0]));
  const files = [...gitLines('ls-files'), ...gitLines('ls-files', '--others', '--exclude-standard')];
  for (const file of new Set(files)) {
    if (!isSource(file) || isTest(file) || !existsSync(path.join(ROOT, file))) continue;
    const text = readFileSync(path.join(ROOT, file), 'utf8');
    for (const [name, count] of Object.entries(RATCHET)) totals[name] += count(text);
  }
  return totals;
}

function ratchetStage() {
  const current = measureDebt();
  if (args.has('--update-baseline')) {
    writeFileSync(BASELINE_FILE, `${JSON.stringify(current, null, 2)}\n`);
    return { errors: [], note: 'baseline written' };
  }
  if (!existsSync(BASELINE_FILE)) return { errors: ['scripts/review-baseline.json is missing: restore it from git'] };
  const baseline = JSON.parse(readFileSync(BASELINE_FILE, 'utf8'));
  const errors = [];
  const better = [];
  for (const [name, count] of Object.entries(current)) {
    const allowed = baseline[name] ?? 0;
    if (count > allowed) errors.push(`${name}: ${allowed} -> ${count}`);
    if (count < allowed) better.push(`${name}: ${allowed} -> ${count}`);
  }
  const warnings = better.length ? [`debt went down (${better.join('; ')}); lock it in with --update-baseline`] : [];
  return { errors, warnings, note: 'known debt did not grow' };
}

// ---------------------------------------------------------------------------
// Tool stages
// ---------------------------------------------------------------------------

function run(script, scriptArgs, { cwd = ROOT, env = {} } = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [script, ...scriptArgs], { cwd, env: { ...process.env, CI: '1', ...env } });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    child.on('error', (error) => resolve({ code: 1, output: String(error) }));
    child.on('close', (code) => resolve({ code, output }));
  });
}

const bin = (...parts) => path.join(ROOT, ...parts);
const tail = (output, count = 25) =>
  output.split('\n').filter((line) => line.trim() && !line.startsWith('env:')).slice(-count).join('\n');
const tool = (script, scriptArgs, options) => async () => {
  if (!existsSync(script)) return { errors: [`${path.relative(ROOT, script)} is missing: run npm ci here and in functions/`] };
  const { code, output } = await run(script, scriptArgs, options);
  return { errors: code === 0 ? [] : [tail(output)] };
};

const eslintTargets = ['app', 'components', 'constants', 'firebase', 'plugins', 'scripts'];
const lint = tool(bin('node_modules/eslint/bin/eslint.js'), [...eslintTargets, '--max-warnings=0']);
const appTypes = tool(bin('node_modules/typescript/bin/tsc'), ['--noEmit']);
const backendTypes = tool(bin('functions/node_modules/typescript/bin/tsc'), ['--noEmit', '-p', 'functions']);
const unitTests = tool(bin('node_modules/jest/bin/jest.js'), ['--ci']);
const selfTest = tool(bin('scripts/review-rules.test.mjs'), []);
/** Rules and functions on the Firebase emulators. CI always runs these. */
const serverTests = tool(bin('scripts/local-server.mjs'), ['--test']);
const expoVersions = tool(bin('node_modules/expo/bin/cli'), ['install', '--check']);

/**
 * Exports the real bundles, then looks for values inside them that only we should have.
 * iOS cannot be built on Windows, so this is the only check it gets here.
 */
async function bundleStage() {
  const outDir = mkdtempSync(path.join(tmpdir(), 'focus-review-'));
  try {
    const { code, output } = await run(bin('node_modules/expo/bin/cli'), [
      'export', '--platform', 'android', '--platform', 'ios', '--no-bytecode', '--output-dir', outDir,
    ]);
    if (code !== 0) return { errors: [tail(output)] };

    const secrets = [
      ...serverSecrets(),
      ...parseEnvFile('.env').filter(({ name }) => name.includes('DEBUG_TOKEN')),
    ].filter(({ value }) => value.length >= 16);
    const errors = [];
    let bytes = 0;
    for (const entry of readdirSync(outDir, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const file = path.join(entry.parentPath, entry.name);
      bytes += statSync(file).size;
      if (!/\.(js|hbc|json)$/.test(entry.name)) continue;
      const text = readFileSync(file, 'latin1');
      for (const { name, value } of secrets) {
        if (text.includes(value)) errors.push(`${name} is inside the app bundle (${entry.name})`);
      }
    }
    return { errors, note: `${(bytes / 1024 / 1024).toFixed(1)} MB exported, none of ${secrets.length} secrets inside` };
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------

const STAGES = [
  { title: 'Secrets', levels: ['quick', 'standard', 'full'], checks: { 'secret scan': secretStage, 'gate self-test': selfTest } },
  { title: 'Change scan', levels: ['quick', 'standard', 'full'], checks: { 'risky changes': changeStage, 'debt ratchet': ratchetStage } },
  {
    title: 'Static and tests',
    levels: ['standard', 'full'],
    checks: { lint, 'app types': appTypes, 'backend types': backendTypes, 'unit tests': unitTests },
  },
  { title: 'Release shape', levels: ['full'], checks: { 'Expo versions': expoVersions, 'Android and iOS bundles': bundleStage, 'rules and functions': serverTests } },
];

let failed = false;
let warningCount = 0;
console.log(`Focus Space review (${LEVEL})`);

for (const { title, checks } of STAGES.filter(({ levels }) => levels.includes(LEVEL))) {
  console.log(`\n${title}`);
  const results = await Promise.all(
    Object.entries(checks).map(async ([name, check]) => {
      const startedAt = Date.now();
      try {
        return { name, ...(await check()), ms: Date.now() - startedAt };
      } catch (error) {
        return { name, errors: [String(error?.stack ?? error)], ms: Date.now() - startedAt };
      }
    }),
  );

  for (const { name, errors, warnings = [], note, ms } of results) {
    const status = errors.length ? 'FAIL' : warnings.length ? 'warn' : ' ok ';
    console.log(`  [${status}] ${name} (${(ms / 1000).toFixed(1)}s)${note && !errors.length ? ` - ${note}` : ''}`);
    errors.forEach((text) => console.log(`         x ${text.replace(/\n/g, '\n           ')}`));
    warnings.forEach((text) => console.log(`         ! ${text}`));
    warningCount += warnings.length;
    failed ||= errors.length > 0;
  }

  if (failed) {
    console.log(`\nStopped at "${title}". Fix this stage before the next one.`);
    process.exit(1);
  }
}

console.log(`\nMachine stages passed with ${warningCount} warning(s).`);
if (LEVEL !== 'quick') console.log('Next: the reading pass in REVIEW.md (find, verify, rank, fix).');
