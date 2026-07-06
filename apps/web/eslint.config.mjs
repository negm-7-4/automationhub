import react from '@automationhub/config/eslint/react';

export default [
  ...react,
  {
    ignores: ['dist/**', 'vite.config.ts'],
  },
];
