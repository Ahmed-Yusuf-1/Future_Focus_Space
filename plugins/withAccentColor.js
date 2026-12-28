const {
  AndroidConfig,
  withAndroidColors,
  withAndroidColorsNight,
  withAndroidStyles,
} = require('expo/config-plugins');

const { Colors, Styles } = AndroidConfig;
const NAME = 'accent';

const withColor = (value) => (config) => {
  config.modResults = Colors.assignColorValue(config.modResults, {
    name: NAME,
    value,
  });
  return config;
};

/**
 * Gives the dialogs of Android, such as the ones that pick a day or a time, a
 * colour of the app. Without it they are teal.
 */
module.exports = function withAccentColor(config, { light, dark }) {
  config = withAndroidColors(config, withColor(light));
  config = withAndroidColorsNight(config, withColor(dark));
  return withAndroidStyles(config, (styles) => {
    styles.modResults = Styles.assignStylesValue(styles.modResults, {
      add: true,
      parent: Styles.getAppThemeGroup(),
      name: 'colorAccent',
      value: `@color/${NAME}`,
    });
    return styles;
  });
};
