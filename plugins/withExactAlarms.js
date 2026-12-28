const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

/**
 * Lets the timer signal its end and the calendar remind on time, also while
 * the phone is asleep. Android 13 and newer give this to timer and calendar
 * apps (it has to be declared in the Play Console). Android 12 only knows the
 * older permission, which newer versions would ask the person about.
 */
const EXACT = 'android.permission.USE_EXACT_ALARM';
const ANDROID_12 = 'android.permission.SCHEDULE_EXACT_ALARM';

module.exports = (config) =>
  withAndroidManifest(config, (mod) => {
    const { manifest } = mod.modResults;
    AndroidConfig.Permissions.ensurePermissions(mod.modResults, [
      EXACT,
      ANDROID_12,
    ]);
    const older = manifest['uses-permission'].find(
      ({ $ }) => $['android:name'] === ANDROID_12,
    );
    older.$['android:maxSdkVersion'] = '32';
    return mod;
  });
