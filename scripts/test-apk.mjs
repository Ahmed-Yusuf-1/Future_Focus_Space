// Builds a release APK that talks to the Firebase emulators on this computer.
//
//   node scripts/test-apk.mjs            for the Android emulator (x86_64)
//   node scripts/test-apk.mjs --phone    for a phone on USB (arm64)
//   ... --live                           the real Firebase project
//   ... --install                        and puts it on the device
//
// With a phone and without --live, run `adb reverse tcp:9099 tcp:9099` and the
// same for 8080, 5001 and 9199, so that localhost on the phone reaches this
// computer.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const phone = process.argv.includes('--phone');
const live = process.argv.includes('--live');
const abi = phone ? 'arm64-v8a' : 'x86_64';
const name = `focus-space-${phone ? 'phone' : 'emulator'}${live ? '-live' : ''}.apk`;

const env = { ...process.env };
// Android Studio does not set this, and Gradle stops without it.
const sdk =
  process.env.ANDROID_HOME ??
  [
    join(homedir(), 'AppData/Local/Android/Sdk'),
    join(homedir(), 'Library/Android/sdk'),
  ].find(existsSync);
if (sdk) env.ANDROID_HOME = sdk;
delete env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST;
delete env.EXPO_PUBLIC_APP_CHECK_DEBUG_BUILD;
const gradleHome = process.env.GRADLE_USER_HOME ?? join(homedir(), '.gradle');
env.FOCUS_SPACE_BUILD_DIR = join(gradleHome, 'focus-space-app');
// 10.0.2.2 is how the Android emulator reaches this computer.
if (!live)
  env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST = phone ? 'localhost' : '10.0.2.2';
// Google Play does not vouch for a build made here. The debug token from .env
// does, so this APK is only for the owner's own devices.
else env.EXPO_PUBLIC_APP_CHECK_DEBUG_BUILD = '1';

const args = [
  'app:assembleRelease',
  `-PreactNativeArchitectures=${abi}`,
  '--parallel',
  '--build-cache',
  '--console=plain',
  '-I',
  join(root, 'scripts', 'local-test.init.gradle'),
];

// The full path, because some shells do not look in the current folder.
const windows = process.platform === 'win32';
const gradlew = join(root, 'android', windows ? 'gradlew.bat' : 'gradlew');
const { status } = spawnSync(
  windows ? `"${gradlew}"` : gradlew,
  args.map((arg) => (windows ? `"${arg}"` : arg)),
  {
    cwd: join(root, 'android'),
    env,
    shell: windows,
    stdio: 'inherit',
  },
);
if (status !== 0) process.exit(status ?? 1);

// A build that talks to the wrong project looks fine until someone signs in.
const script = readFileSync(
  join(
    env.FOCUS_SPACE_BUILD_DIR,
    'generated/assets/react/release/index.android.bundle',
  ),
);
const usesEmulators = script.includes('demo-focus-space');
if (live === usesEmulators) {
  console.error(
    `This build talks to the ${live ? 'emulators' : 'real project'}, which is ` +
      'not what was asked for. Delete the folder ' +
      `${env.FOCUS_SPACE_BUILD_DIR} and build again.`,
  );
  process.exit(1);
}

const out = join(root, 'dist', 'apk');
mkdirSync(out, { recursive: true });
copyFileSync(
  join(env.FOCUS_SPACE_BUILD_DIR, 'outputs/apk/release/app-release.apk'),
  join(out, name),
);
console.log(`Built dist/apk/${name}`);
if (live) console.log('It holds the App Check debug token: do not pass it on.');

if (process.argv.includes('--install')) {
  const adb = sdk ? join(sdk, 'platform-tools', 'adb') : 'adb';
  // -d is the phone on USB, -e the emulator.
  const { status: installed } = spawnSync(
    adb,
    [phone ? '-d' : '-e', 'install', '-r', join(out, name)],
    { stdio: 'inherit' },
  );
  if (installed !== 0) {
    console.error(
      'Not installed. For "no devices found", connect the phone with USB ' +
        'debugging on. If it says UPDATE_INCOMPATIBLE, the app on the device was ' +
        'signed by someone else, such as EAS or the Play Store. Removing that ' +
        'one first also removes what it saved on the device.',
    );
    process.exit(1);
  }
}
