import { Inject, Injectable } from '@nestjs/common'
import type { ReadinessResponse } from '@tenvero/contracts'
import { measureProbe } from './probe.js'
import { ClamAvProbe } from './probes/clamav.probe.js'
import { DatabaseProbe } from './probes/database.probe.js'
import { ObjectStorageProbe } from './probes/object-storage.probe.js'
import { RedisProbe } from './probes/redis.probe.js'
import { SmtpProbe } from './probes/smtp.probe.js'

@Injectable()
export class ReadinessService {
  constructor(
    @Inject(DatabaseProbe) private readonly database: DatabaseProbe,
    @Inject(RedisProbe) private readonly redis: RedisProbe,
    @Inject(ObjectStorageProbe) private readonly objectStorage: ObjectStorageProbe,
    @Inject(SmtpProbe) private readonly smtp: SmtpProbe,
    @Inject(ClamAvProbe) private readonly malwareScanner: ClamAvProbe,
  ) {}

  async check(): Promise<ReadinessResponse> {
    const [database, redis, objectStorage, smtp, malwareScanner] = await Promise.all([
      measureProbe(this.database, 'Database unavailable'),
      measureProbe(this.redis, 'Redis unavailable'),
      measureProbe(this.objectStorage, 'Object storage unavailable'),
      measureProbe(this.smtp, 'SMTP unavailable'),
      measureProbe(this.malwareScanner, 'Malware scanner unavailable'),
    ])
    const checks = { database, redis, objectStorage, smtp, malwareScanner }

    return {
      status: Object.values(checks).every((check) => check.status === 'up') ? 'ready' : 'unready',
      checks,
    }
  }
}
