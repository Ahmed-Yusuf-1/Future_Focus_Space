import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  RATCHET, checkAddedLine, findSecrets, findSecretsInLog, findTestOnlySettings, isForbiddenFile, parseAddedLines, parseEnvText,
} from './review-rules.mjs';

// Built at run time so this file never contains something that looks real.
const fakeGoogleKey = `AI${'za'}${'A'.repeat(35)}`;
const localValue = { name: 'GEMINI_API_KEY', value: 'made-up-value-1234567890' };

test('files that hold credentials are refused', () => {
  for (const file of ['.env', 'functions/.env', 'functions/.secret.local', '.env.local', 'google-services.json', 'android/app/google-services.json',
    'ios/GoogleService-Info.plist', 'upload.jks', 'release.keystore', 'AuthKey_1.p8', 'functions/firebase-debug.log', 'docs/private/notes.md']) {
    assert.equal(isForbiddenFile(file), true, file);
  }
  for (const file of ['functions/.env.example', 'android/app/debug.keystore', 'app/index.tsx', 'components/environment.ts']) {
    assert.equal(isForbiddenFile(file), false, file);
  }
});

test('known key shapes are reported by line, without the value', () => {
  const problems = findSecrets(`first\nconst key = '${fakeGoogleKey}';`, 'app/a.ts');
  assert.deepEqual(problems, ['app/a.ts:2 looks like a Google API key']);
  assert.ok(!problems.join().includes(fakeGoogleKey));
  const header = ['-----BEGIN', 'PRIVATE KEY-----'].join(' ');
  assert.equal(findSecrets(header, 'x').length, 1);
});

test('an exact copy of a local value is caught whatever it looks like', () => {
  const problems = findSecrets(`// ${localValue.value}`, 'app/a.ts', [localValue]);
  assert.deepEqual(problems, ['app/a.ts:1 contains the local value of GEMINI_API_KEY']);
});

test('a test server is refused in the files a store build reads', () => {
  const name = 'EXPO_PUBLIC_FIREBASE_EMULATOR_HOST';
  assert.equal(findTestOnlySettings(`A=1\n${name}=10.0.2.2`, '.env').length, 1);
  assert.equal(findTestOnlySettings(`"${name}": "localhost"`, 'eas.json').length, 1);
  assert.deepEqual(findTestOnlySettings(`# ${name}=10.0.2.2\nA=1`, '.env'), []);
});

test('ordinary code is not reported', () => {
  const code = "import { GEMINI } from './env';\nconst key = process.env.GEMINI_API_KEY;\nconst id = 'risk-assessment';";
  assert.deepEqual(findSecrets(code, 'app/a.ts', [localValue]), []);
});

test('a key added in one unpushed commit and removed in the next is still caught', () => {
  const log = [
    'commit bbb2222', '--- a/app/a.ts', '+++ b/app/a.ts', `-const k = '${fakeGoogleKey}';`,
    'commit aaa1111', '--- a/app/a.ts', '+++ b/app/a.ts', `+const k = '${fakeGoogleKey}';`,
  ].join('\n');
  assert.deepEqual(findSecretsInLog(log), ['unpushed commit aaa1111 (app/a.ts) looks like a Google API key']);
});

test('env files are read with quotes, exports and Windows line endings', () => {
  assert.deepEqual(parseEnvText('# note\r\nA_KEY="one"\r\nexport B_KEY=two\r\nEMPTY=""'), [
    { name: 'A_KEY', value: 'one' }, { name: 'B_KEY', value: 'two' }, { name: 'EMPTY', value: '' },
  ]);
});

test('added lines keep their real line numbers', () => {
  const diff = '--- a/app/a.ts\n+++ b/app/a.ts\n@@ -4,0 +5,2 @@\n+one\n+two\n@@ -9 +11 @@\n-old\n+three';
  assert.deepEqual(parseAddedLines(diff).map(({ line, text }) => [line, text]), [[5, 'one'], [6, 'two'], [11, 'three']]);
});

test('risky added lines are sorted into errors and warnings', () => {
  const check = (file, text) => checkAddedLine({ file, line: 1, text });
  assert.equal(check('app/a.tsx', `${'<'.repeat(7)} HEAD`).errors.length, 1);
  assert.equal(check('components/__tests__/a-test.ts', `it.${'only'}('x')`).errors.length, 1);
  assert.equal(check('app/a.tsx', '  debugger;').errors.length, 1);
  assert.equal(check('app/a.tsx', '// eslint-disable-next-line').warnings.length, 1);
  assert.deepEqual(check('app/a.tsx', 'const total = 1;'), { errors: [], warnings: [] });
});

test('debt counters count what they claim to', () => {
  const measure = (name, text) => RATCHET[name](text);
  assert.equal(measure('empty catch blocks', 'try {} catch {}\ntry {} catch (e) { }\ntry {} catch (e) { log(e) }'), 2);
  assert.equal(measure('uses of any', 'const a: any = b as any; const company = 1;'), 2);
  assert.equal(measure('inline storage keys', "AsyncStorage.getItem('x'); AsyncStorage.getItem(KEYS.x);"), 1);
  const tappables = '<Pressable onPress={() => go()} accessibilityRole="button">\n<Pressable onPress={() => go()}>';
  assert.equal(measure('tappables without an accessibility role', tappables), 1);
  assert.equal(measure('lines over 1000 in one file', 'x\n'.repeat(1004)), 5);
});
