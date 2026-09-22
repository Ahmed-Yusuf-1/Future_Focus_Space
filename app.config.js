// EAS file variables resolve to temporary paths on the build worker.
// Local development falls back to the gitignored Firebase files from app.json.
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    googleServicesFile:
      process.env.GOOGLE_SERVICES_JSON || config.android.googleServicesFile,
  },
  ios: {
    ...config.ios,
    googleServicesFile:
      process.env.GOOGLE_SERVICES_PLIST || config.ios.googleServicesFile,
  },
});
