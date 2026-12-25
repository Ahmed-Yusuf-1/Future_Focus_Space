// Runs the whole backend on this computer: accounts, database, files and
// functions, with stand-ins for Gemini and the push service.
//
//   node scripts/local-server.mjs           keeps running, for a local test build
//   node scripts/local-server.mjs --test    runs tests/server and stops
//
// The made-up project "demo-focus-space" makes Firebase refuse real services,
// and nothing is read from functions/.env.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { delimiter, join, resolve } from 'node:path';
import { startOutside } from '../tests/server/outside.mjs';

const root = resolve(import.meta.dirname, '..');
const isTest = process.argv.includes('--test');

/** The database emulator needs Java 21. Android Studio brings its own. */
function findJava() {
  const homes = [
    process.env.JAVA_HOME,
    'C:/Program Files/Android/Android Studio/jbr',
    '/Applications/Android Studio.app/Contents/jbr/Contents/Home',
  ];
  const isNewEnough = (java) => {
    const { stderr } = spawnSync(java, ['-version'], { encoding: 'utf8' });
    return Number(/version "(\d+)/.exec(stderr ?? '')?.[1]) >= 21;
  };
  if (isNewEnough('java')) return null;
  for (const home of homes.filter(Boolean)) {
    const bin = join(home, 'bin');
    if (existsSync(bin) && isNewEnough(join(bin, 'java'))) return bin;
  }
  console.error('Java 21 or newer is needed. Set JAVA_HOME to it.');
  process.exit(1);
}

const build = spawnSync(
  process.execPath,
  [
    join(root, 'functions/node_modules/typescript/bin/tsc'),
    '-p',
    join(root, 'functions'),
  ],
  { stdio: 'inherit' },
);
if (build.status !== 0) process.exit(build.status ?? 1);

// Settings of its own, so that the real ones are neither read nor changed.
const settings = join(root, 'dist', 'local-server');
mkdirSync(settings, { recursive: true });
writeFileSync(join(settings, '.env'), 'ENFORCE_APP_CHECK=false\n');
// Secrets are only read from here. Without the file, Firebase would ask Google
// for the real one. The key never leaves this computer, see below.
const secrets = join(root, 'functions', '.secret.local');
if (!existsSync(secrets)) writeFileSync(secrets, 'GEMINI_API_KEY=made-up\n');

const outside = await startOutside();
const java = findJava();
// Windows calls this variable "Path".
const pathName =
  Object.keys(process.env).find((name) => name.toUpperCase() === 'PATH') ??
  'PATH';
const env = {
  ...process.env,
  [pathName]: java
    ? `${java}${delimiter}${process.env[pathName]}`
    : process.env[pathName],
  GOOGLE_GEMINI_BASE_URL: outside.url,
  EXPO_BASE_URL: outside.url,
};

const options = ['--config', 'firebase.local.json', '--project'];
const command = isTest
  ? [
      'emulators:exec',
      ...options,
      'demo-focus-space',
      '"node --test --test-concurrency=1 tests/server/*.test.mjs"',
    ]
  : ['emulators:start', ...options, 'demo-focus-space'];

// Through a shell, because on Windows firebase is a .cmd file.
const firebase = spawn(['firebase', ...command].join(' '), {
  cwd: root,
  env,
  shell: true,
  stdio: 'inherit',
});
firebase.on('exit', (code) => {
  outside.stop();
  process.exit(code ?? 1);
});
