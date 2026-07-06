import base from '@automationhub/config/eslint/base';

export default [
  ...base,
  {
    rules: {
      // NestJS relies heavily on decorator metadata and DI; relax a few rules
      // that fight idiomatic Nest code.
      '@typescript-eslint/no-extraneous-class': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      // `consistent-type-imports` is unsafe with emitDecoratorMetadata: marking a
      // constructor-injected class as a type import elides it from the emitted JS,
      // so `design:paramtypes` degrades to Object and Nest DI breaks at runtime.
      '@typescript-eslint/consistent-type-imports': 'off',
    },
  },
];
