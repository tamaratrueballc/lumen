/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  setupFiles: ['./jest.setup.js'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    // lucide-react-native resolves to .mjs for React Native; Jest uses its CommonJS build.
    '^lucide-react-native$':
      '<rootDir>/../../node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
    '^@lumen/i18n/locales/(.*)$': '<rootDir>/../../packages/i18n/src/locales/$1',
  },
  testPathIgnorePatterns: ['/node_modules/', '/.expo/'],
};
