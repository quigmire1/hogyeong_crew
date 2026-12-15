const { withAppBuildGradle } = require('@expo/config-plugins');

const MARKER = '// Hogyeong Play upload signing (Firebase APKs keep the debug key)';

const patchPlaySigning = (input) => {
  let contents = input;
  if (contents.includes(MARKER)) return contents;

  const signingStart = '    signingConfigs {\n';
  const debugSigning = '            signingConfig signingConfigs.debug';
  const releaseSigningIndex = contents.lastIndexOf(debugSigning);
  if (!contents.includes(signingStart) || releaseSigningIndex < 0) {
    throw new Error('Cannot find Android signing configuration for Play upload');
  }

  contents = contents.replace(signingStart, `${signingStart}        ${MARKER}\n        if (System.getenv('HOGYEONG_PLAY_SIGNING') == '1') {\n            if (!System.getenv('HOGYEONG_PLAY_UPLOAD_KEYSTORE') || !System.getenv('HOGYEONG_PLAY_UPLOAD_PASSWORD')) {\n                throw new GradleException('Play upload signing environment is incomplete')\n            }\n            playUpload {\n                storeFile file(System.getenv('HOGYEONG_PLAY_UPLOAD_KEYSTORE'))\n                storePassword System.getenv('HOGYEONG_PLAY_UPLOAD_PASSWORD')\n                keyAlias 'hogyeong-play-upload'\n                keyPassword System.getenv('HOGYEONG_PLAY_UPLOAD_PASSWORD')\n            }\n        }\n`);

  const newReleaseSigningIndex = contents.lastIndexOf(debugSigning);
  contents = `${contents.slice(0, newReleaseSigningIndex)}            signingConfig System.getenv('HOGYEONG_PLAY_SIGNING') == '1' ? signingConfigs.playUpload : signingConfigs.debug${contents.slice(newReleaseSigningIndex + debugSigning.length)}`;
  return contents;
};

module.exports = (config) => withAppBuildGradle(config, (mod) => {
  mod.modResults.contents = patchPlaySigning(mod.modResults.contents);
  return mod;
});

module.exports.patchPlaySigning = patchPlaySigning;
