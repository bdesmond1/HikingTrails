module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    // Lets us `import { ALPHA_VANTAGE_API_KEY } from '@env'` (values come from .env)
    ['module:react-native-dotenv', { moduleName: '@env', path: '.env', safe: false }],
  ],
};
