const { withAppBuildGradle } = require('expo/config-plugins');

const ANCHOR = /^( *)namespace ['"].*['"]\r?\n/m;
const MARKER = 'cxx/focus-space';

/**
 * Windows allows 260 characters per path, and some C++ object files go past
 * that when they are built inside the repository. Building them in a short
 * folder next to the Gradle cache keeps them under. Other systems ignore this.
 */
const addShortBuildPath = (gradle) => {
  if (gradle.includes(MARKER)) return gradle;
  if (!ANCHOR.test(gradle)) throw new Error('withShortNativeBuildPath: no namespace line in app/build.gradle');
  return gradle.replace(
    ANCHOR,
    (line, indent) => `${line}
${indent}// Added by plugins/withShortNativeBuildPath.js: Windows allows 260 characters per path.
${indent}if (System.getProperty('os.name').startsWith('Windows')) {
${indent}    externalNativeBuild.cmake.buildStagingDirectory = new File(gradle.gradleUserHomeDir, '${MARKER}')
${indent}}
`,
  );
};

module.exports = (config) =>
  withAppBuildGradle(config, (gradleConfig) => {
    gradleConfig.modResults.contents = addShortBuildPath(gradleConfig.modResults.contents);
    return gradleConfig;
  });
