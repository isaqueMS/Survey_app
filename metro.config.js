const { getDefaultConfig } = require('@expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.blockList = [
  /.*\.txt$/,
  /.*\.log$/,
  /node_modules\/.*\/node_modules\/react-native\/.*/,
];

// Desativa a verificação de origem para evitar o erro "Unauthorized request"
// config.server = {
//   ...config.server,
//   enhancedSecurity: false,
// };

module.exports = config;
