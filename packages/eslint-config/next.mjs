import nextCoreWebVitals from 'eslint-config-next/core-web-vitals'
import nextTypeScript from 'eslint-config-next/typescript'
import reactConfig from './react.mjs'

export default [...reactConfig, ...nextCoreWebVitals, ...nextTypeScript]
