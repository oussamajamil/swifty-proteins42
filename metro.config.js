// Learn more: https://docs.expo.dev/guides/customizing-metro/
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Bundle `assets/data/ligands.txt` as a raw asset so the app can read it at runtime.
config.resolver.assetExts.push('txt');

module.exports = config;
