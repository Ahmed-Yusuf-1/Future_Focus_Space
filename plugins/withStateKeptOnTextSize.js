const { withAndroidManifest } = require('expo/config-plugins');

/**
 * Android restarts a screen when the text size, display size or language
 * changes, which would throw away whatever was being typed. React Native can
 * apply these changes while running, so the restart is not needed.
 */
const HANDLED = ['fontScale', 'density', 'locale', 'layoutDirection'];

module.exports = (config) =>
  withAndroidManifest(config, (mod) => {
    const [application] = mod.modResults.manifest.application;
    const main = application.activity.find(
      ({ $ }) => $['android:name'] === '.MainActivity',
    );
    const current = main.$['android:configChanges'].split('|');
    main.$['android:configChanges'] = [
      ...new Set([...current, ...HANDLED]),
    ].join('|');
    return mod;
  });
