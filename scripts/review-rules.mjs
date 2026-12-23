/**
 * Pure detection rules for scripts/review.mjs. Nothing here touches git, the
 * disk or the network, so every rule can be tested with plain strings.
 */

const FORBIDDEN_FILES = [
  /(^|\/)[^/]*\.?secret\.local$/i,
  /^docs\/private\//i,
  /(^|\/)\.env($|\.(?!example$))/i,
  /(^|\/)google-services\.json$/i,
  /(^|\/)GoogleService-Info\.plist$/i,
  /\.(jks|p8|p12|pem|key|mobileprovision|keystore)$/i,
  /service-?account.*\.json$/i,
  /(firebase|firestore|ui)-debug.*\.log$/i,
];
// The Android debug keystore is the public, well-known one shipped with the SDK.
const ALLOWED_FILES = new Set(['android/app/debug.keystore']);

const SECRET_PATTERNS = [
  ['Google API key', /AIza[0-9A-Za-z_-]{35}/],
  ['Google OAuth secret', /GOCSPX-[0-9A-Za-z_-]{20,}/],
  ['Google access token', /ya29\.[0-9A-Za-z_-]{20,}/],
  ['Google refresh token', /1\/\/0[0-9A-Za-z_-]{30,}/],
  ['private key', /-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----/],
  ['GitHub token', /(?:gh[pousr]_[0-9A-Za-z]{36,}|github_pat_[0-9A-Za-z_]{40,})/],
  ['AI provider key', /sk-(?:ant-|proj-)?[0-9A-Za-z_-]{32,}/],
  ['AWS access key', /AKIA[0-9A-Z]{16}/],
  ['Slack token', /xox[abprs]-[0-9A-Za-z-]{10,}/],
];

export const isForbiddenFile = (file) =>
  !ALLOWED_FILES.has(file) && FORBIDDEN_FILES.some((pattern) => pattern.test(file));

export const isSource = (file) => /^(app|components|constants|firebase|functions\/src|hooks|services|types)\/.*\.tsx?$/.test(file);
export const isTest = (file) => /(__tests__|\.test\.|-test\.)/.test(file);

export function parseEnvText(text) {
  return text
    .split(/\r?\n/)
    .map((line) => /^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line))
    .filter(Boolean)
    .map(([, name, raw]) => ({ name, value: raw.trim().replace(/^(["'])(.*)\1$/, '$2').trim() }));
}

/**
 * Settings that point the app at a test server. Only scripts/test-apk.mjs may
 * set them, for one build; in a file they would end up in a store build.
 */
const TEST_ONLY_SETTINGS = ['EXPO_PUBLIC_FIREBASE_EMULATOR_HOST', 'EXPO_PUBLIC_APP_CHECK_DEBUG_BUILD'];

export function findTestOnlySettings(text, label) {
  return text
    .split(/\r?\n/)
    .flatMap((line, index) =>
      TEST_ONLY_SETTINGS.filter((name) => !/^\s*#/.test(line) && line.includes(name)).map(
        (name) => `${label}:${index + 1} sets ${name}, which only a local test build may use`,
      ),
    );
}

/** Names what a line leaks without ever repeating the value. */
function secretsInLine(line, exactValues) {
  const kinds = SECRET_PATTERNS.filter(([, pattern]) => pattern.test(line)).map(([kind]) => `looks like a ${kind}`);
  const copies = exactValues.filter(({ value }) => line.includes(value)).map(({ name }) => `contains the local value of ${name}`);
  return [...kinds, ...copies];
}

export function findSecrets(text, label, exactValues = []) {
  return text
    .split('\n')
    .flatMap((line, index) => secretsInLine(line, exactValues).map((problem) => `${label}:${index + 1} ${problem}`));
}

/** Reads `git log -p --format="commit %h"`: a key that was added and later removed is still published by a push. */
export function findSecretsInLog(log, exactValues = []) {
  const problems = new Set();
  let commit = '';
  let file = '';
  for (const line of log.split('\n')) {
    if (line.startsWith('commit ')) commit = line.slice(7).trim();
    else if (line.startsWith('+++ ')) file = line.slice(6);
    else if (line.startsWith('+')) {
      secretsInLine(line, exactValues).forEach((problem) => problems.add(`unpushed commit ${commit} (${file}) ${problem}`));
    }
  }
  return [...problems];
}

/** Turns `git diff --unified=0` into the added lines with their real line numbers. */
export function parseAddedLines(diff) {
  const added = [];
  let file = '';
  let line = 0;
  for (const text of diff.split('\n')) {
    if (text.startsWith('+++ ')) file = text.slice(6);
    else if (text.startsWith('@@')) line = Number(/\+(\d+)/.exec(text)?.[1] ?? 0);
    else if (text.startsWith('+')) added.push({ file, line: line++, text: text.slice(1) });
  }
  return added;
}

export function checkAddedLine({ file, line, text }) {
  const where = `${file}:${line}`;
  const errors = [];
  const warnings = [];
  if (/^(<{7}|>{7}) /.test(text)) errors.push(`${where} merge conflict marker`);
  if (isTest(file) && /\b(it|test|describe)\.only\(/.test(text)) errors.push(`${where} .only hides the other tests`);
  if (isSource(file)) {
    if (/^\s*debugger\b/.test(text)) errors.push(`${where} debugger statement`);
    if (/eslint-disable/.test(text)) warnings.push(`${where} silences a lint rule; explain why in the PR`);
    if (/\b(TODO|FIXME)\b/.test(text)) warnings.push(`${where} unfinished work; link it to plan.md`);
  }
  return { errors, warnings };
}

const count = (text, pattern) => (text.match(pattern) ?? []).length;

/** Known debt that may shrink but never grow. */
export const RATCHET = {
  'empty catch blocks': (text) => count(text, /catch\s*(\([^)]*\))?\s*\{\s*\}/g),
  'uses of any': (text) => count(text, /(:\s*any\b|\bas any\b|<any>)/g),
  'console.log calls': (text) => count(text, /console\.log\(/g),
  'inline storage keys': (text) => count(text, /AsyncStorage\.\w+\(\s*\[?\s*['"`]/g),
  'tappables without an accessibility role': (text) =>
    (text.match(/<(Pressable|TouchableOpacity)\b(?:=>|[^>])*>/g) ?? []).filter((tag) => !/accessibilityRole/.test(tag)).length,
  'lines over 1000 in one file': (text) => Math.max(0, text.split('\n').length - 1000),
};
