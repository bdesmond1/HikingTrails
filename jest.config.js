module.exports = {
  preset: '@react-native/jest-preset',
  transform: {
    '^.+\\.jsx?$': 'babel-jest',
  },
  // These packages ship untranspiled code, so let Babel process them.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|@react-native-async-storage|react-native-.*|gifted-charts-core)/)',
  ],
};
