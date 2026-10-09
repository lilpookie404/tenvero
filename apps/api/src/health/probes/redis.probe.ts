import { Inject, Injectable, type OnModuleDestroy } from '@nestjs/common'
import type { ApiEnvironment } from '@tenvero/config'
import { Redis } from 'ioredis'
import { API_ENVIRONMENT } from '../../config/api-environment.js'
import type { DependencyProbe } from '../probe.js'

@Injectable()
export class RedisProbe implements DependencyProbe, OnModuleDestroy {
  private readonly redis: Redis

  constructor(@Inject(API_ENVIRONMENT) environment: ApiEnvironment) {
    this.redis = new Redis(environment.REDIS_URL, {
      lazyConnect: true,
      connectTimeout: 2_000,
      commandTimeout: 2_000,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
    })
    this.redis.on('error', () => undefined)
  }

  async check(): Promise<void> {
    if (this.redis.status === 'wait') await this.redis.connect()
    await this.redis.ping()
  }

  onModuleDestroy(): void {
    this.redis.disconnect()
  }
}
