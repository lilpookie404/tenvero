import hooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import baseConfig from './base.mjs'

export default [
  ...baseConfig,
  hooks.configs.flat.recommended,
  {
    languageOptions: { globals: globals.browser },
  },
]
