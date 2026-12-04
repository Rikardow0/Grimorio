import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'public/**/*', 'scripts/**/*', 'src/**/*']
  },
  firebaseRulesPlugin.configs['flat/recommended']
];
