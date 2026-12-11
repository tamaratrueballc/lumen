// Expo's default Metro config detects pnpm workspaces automatically (watch folders
// and hoisted node_modules), so no custom resolver settings are needed.
const { getDefaultConfig } = require('expo/metro-config');

module.exports = getDefaultConfig(__dirname);
