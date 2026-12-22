const { getDefaultConfig } = require('expo/metro-config');
const path = require('node:path');

const config = getDefaultConfig(__dirname);
// The rules for days, periods and cycles are shared with the web app.
config.watchFolders = [path.resolve(__dirname, '../web/src/lib')];

module.exports = config;
