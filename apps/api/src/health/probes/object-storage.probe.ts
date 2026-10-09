import { HeadBucketCommand, S3Client } from '@aws-sdk/client-s3'
import { Inject, Injectable, type OnModuleDestroy } from '@nestjs/common'
import type { ApiEnvironment } from '@tenvero/config'
import { API_ENVIRONMENT } from '../../config/api-environment.js'
import type { DependencyProbe } from '../probe.js'

@Injectable()
export class ObjectStorageProbe implements DependencyProbe, OnModuleDestroy {
  private readonly bucket: string
  private readonly client: S3Client

  constructor(@Inject(API_ENVIRONMENT) environment: ApiEnvironment) {
    this.bucket = environment.S3_BUCKET
    const credentials =
      environment.S3_ACCESS_KEY && environment.S3_SECRET_KEY
        ? {
            accessKeyId: environment.S3_ACCESS_KEY,
            secretAccessKey: environment.S3_SECRET_KEY,
          }
        : undefined

    this.client = new S3Client({
      endpoint: environment.S3_ENDPOINT,
      region: environment.S3_REGION,
      forcePathStyle: true,
      ...(credentials ? { credentials } : {}),
      requestHandler: { requestTimeout: 2_000, connectionTimeout: 2_000 },
    })
  }

  async check(): Promise<void> {
    await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }))
  }

  onModuleDestroy(): void {
    this.client.destroy()
  }
}
