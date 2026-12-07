// Jest uses the library's own mock: the real SafeAreaProvider renders nothing
// until the device reports its screen insets, which never happens in tests.
module.exports = require('react-native-safe-area-context/jest/mock').default;
