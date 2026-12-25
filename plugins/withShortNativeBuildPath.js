const { withGradleProperties, withProjectBuildGradle } = require('expo/config-plugins');

/**
 * Keeps local Android builds under Windows' 260 character path limit, without
 * asking anyone to change system settings. C++ object files for packages in
 * node_modules go past it in two ways, so there are two parts:
 *
 * 1. Build them in a short folder next to the Gradle cache.
 * 2. Let CMake shorten long names again. Expo raises that limit to 1024 for
 *    computers that have long paths turned on; 0 restores CMake's own limit.
 */
const PATH_LIMIT = { type: 'property', key: 'expo.android.cmakeObjectPathMax', value: '0' };

const MARKER = '// withShortNativeBuildPath';
const BLOCK = `${MARKER}: Windows allows 260 characters per path, and C++ object files inside
// node_modules go past that. Build them in a short folder next to the Gradle cache.
if (System.getProperty('os.name').startsWith('Windows')) {
  subprojects { subproject ->
    ['com.android.application', 'com.android.library'].each { id ->
      subproject.plugins.withId(id) {
        subproject.android.externalNativeBuild.cmake.buildStagingDirectory =
          new File(gradle.gradleUserHomeDir, "cxx/focus-space/\${subproject.name}")
      }
    }
  }
}
`;
// The React plugins start evaluating the subprojects, so this has to come first.
const ANCHOR = /^apply plugin:/m;

const withShortBuildFolder = (config) =>
  withProjectBuildGradle(config, (gradleConfig) => {
    const { contents } = gradleConfig.modResults;
    if (contents.includes(MARKER)) return gradleConfig;
    if (!ANCHOR.test(contents)) throw new Error('withShortNativeBuildPath: no "apply plugin" line in build.gradle');
    gradleConfig.modResults.contents = contents.replace(ANCHOR, (line) => `${BLOCK}\n${line}`);
    return gradleConfig;
  });

const withShortenedNames = (config) =>
  withGradleProperties(config, (gradleConfig) => {
    gradleConfig.modResults = [...gradleConfig.modResults.filter(({ key }) => key !== PATH_LIMIT.key), PATH_LIMIT];
    return gradleConfig;
  });

module.exports = (config) => withShortenedNames(withShortBuildFolder(config));
