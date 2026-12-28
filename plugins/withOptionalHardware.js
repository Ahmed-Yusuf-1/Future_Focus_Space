const { withAndroidManifest } = require('expo/config-plugins');

/**
 * Asking for the microphone, or for portrait, makes Google Play hide the app
 * from devices that do not have it. Active Recall works without a microphone,
 * and the pages work in any shape.
 */
const OPTIONAL = [
  'android.hardware.microphone',
  'android.hardware.screen.portrait',
];

module.exports = (config) =>
  withAndroidManifest(config, (mod) => {
    const { manifest } = mod.modResults;
    const others = (manifest['uses-feature'] ?? []).filter(
      ({ $ }) => !OPTIONAL.includes($['android:name']),
    );
    manifest['uses-feature'] = [
      ...others,
      ...OPTIONAL.map((name) => ({
        $: { 'android:name': name, 'android:required': 'false' },
      })),
    ];
    return mod;
  });
