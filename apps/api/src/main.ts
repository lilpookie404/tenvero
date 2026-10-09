import 'reflect-metadata'
import type { ApiEnvironment } from '@tenvero/config'
import { configureApplication, createApplication } from './bootstrap.js'
import { API_ENVIRONMENT } from './config/api-environment.js'

const app = await createApplication()
configureApplication(app)
const environment = app.get<ApiEnvironment>(API_ENVIRONMENT)
await app.listen(environment.PORT, '0.0.0.0')
