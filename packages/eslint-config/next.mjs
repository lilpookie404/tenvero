import nextCoreWebVitals from 'eslint-config-next/core-web-vitals'
import nextTypeScript from 'eslint-config-next/typescript'
import hooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import baseConfig from './base.mjs'

export default [
  ...baseConfig,
  hooks.configs.flat.recommended,
  { languageOptions: { globals: globals.browser } },
  ...nextCoreWebVitals,
  ...nextTypeScript,
]
