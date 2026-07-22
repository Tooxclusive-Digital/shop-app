const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Import .svg files directly as React components (react-native-svg-transformer).
// Mutate the default config in place — replacing config.transformer/resolver
// with spread copies drops the internal marker EAS uses to verify the config
// extends @expo/metro-config, which makes builds warn and abort.
config.transformer.babelTransformerPath = require.resolve(
  "react-native-svg-transformer/expo",
);
config.resolver.assetExts = config.resolver.assetExts.filter(
  (ext) => ext !== "svg",
);
config.resolver.sourceExts.push("svg");

module.exports = config;
