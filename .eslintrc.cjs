module.exports = {
  root: true,
  extends: ['expo', 'prettier'],
  plugins: ['react-native-a11y'],
  rules: {
    'react-native-a11y/has-valid-accessibility-actions': 'warn',
    'react-native-a11y/has-valid-accessibility-role': 'warn',
    'react-native-a11y/no-nested-touchables': 'warn',
  },
  ignorePatterns: ['dist/', 'coverage/', 'node_modules/'],
};
