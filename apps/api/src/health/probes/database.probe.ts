import { Inject, Injectable, type OnModuleDestroy } from '@nestjs/common'
import type { ApiEnvironment } from '@tenvero/config'
import { createDatabaseHealthConnection, type DatabaseHealthConnection } from '@tenvero/database'
import { API_ENVIRONMENT } from '../../config/api-environment.js'
import type { DependencyProbe } from '../probe.js'

@Injectable()
export class DatabaseProbe implements DependencyProbe, OnModuleDestroy {
  private readonly database: DatabaseHealthConnection

  constructor(@Inject(API_ENVIRONMENT) environment: ApiEnvironment) {
    this.database = createDatabaseHealthConnection(environment.DATABASE_URL)
  }

  async check(): Promise<void> {
    await this.database.check()
  }

  async onModuleDestroy(): Promise<void> {
    await this.database.disconnect()
  }
}
