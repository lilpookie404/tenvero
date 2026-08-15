import { Module } from '@nestjs/common'
import { parseApiEnv, type ApiEnvironment } from '@tenvero/config'
import { API_ENVIRONMENT } from './config/api-environment.js'
import { HealthController } from './health/health.controller.js'
import { ClamAvProbe } from './health/probes/clamav.probe.js'
import { DatabaseProbe } from './health/probes/database.probe.js'
import { ObjectStorageProbe } from './health/probes/object-storage.probe.js'
import { RedisProbe } from './health/probes/redis.probe.js'
import { SmtpProbe } from './health/probes/smtp.probe.js'
import { ReadinessService } from './health/readiness.service.js'
import { PlatformLogger } from './logging/platform-logger.js'
import { MetadataController } from './metadata/metadata.controller.js'

@Module({
  controllers: [HealthController, MetadataController],
  providers: [
    {
      provide: API_ENVIRONMENT,
      useFactory: (): ApiEnvironment => parseApiEnv(process.env),
    },
    PlatformLogger,
    DatabaseProbe,
    RedisProbe,
    ObjectStorageProbe,
    SmtpProbe,
    ClamAvProbe,
    ReadinessService,
  ],
  exports: [API_ENVIRONMENT, PlatformLogger, ReadinessService],
})
export class AppModule {}
