import { Inject, Injectable } from '@nestjs/common'
import type { ApiEnvironment } from '@tenvero/config'
import pino, { type Logger } from 'pino'
import { API_ENVIRONMENT } from '../config/api-environment.js'

@Injectable()
export class PlatformLogger {
  readonly logger: Logger

  constructor(@Inject(API_ENVIRONMENT) environment: ApiEnvironment) {
    this.logger = pino({
      level: environment.LOG_LEVEL,
      base: {
        service: 'tenvero-api',
        version: environment.APP_VERSION,
        environment: environment.NODE_ENV,
      },
      timestamp: pino.stdTimeFunctions.isoTime,
    })
  }
}
