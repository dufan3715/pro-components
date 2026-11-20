/** @type {import('stylelint').Config} */
export default {
  extends: [
    'stylelint-config-rational-order',
    'stylelint-config-recommended-vue',
    'stylelint-prettier/recommended',
  ],
  rules: {
    'no-empty-source': null,
  },
};
