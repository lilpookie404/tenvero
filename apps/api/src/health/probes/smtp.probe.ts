import { Inject, Injectable } from '@nestjs/common'
import type { ApiEnvironment } from '@tenvero/config'
import nodemailer, { type Transporter } from 'nodemailer'
import { API_ENVIRONMENT } from '../../config/api-environment.js'
import type { DependencyProbe } from '../probe.js'

@Injectable()
export class SmtpProbe implements DependencyProbe {
  private readonly transport: Transporter

  constructor(@Inject(API_ENVIRONMENT) environment: ApiEnvironment) {
    this.transport = nodemailer.createTransport({
      host: environment.SMTP_HOST,
      port: environment.SMTP_PORT,
      secure: false,
      connectionTimeout: 5_000,
      greetingTimeout: 5_000,
      socketTimeout: 5_000,
    })
  }

  async check(): Promise<void> {
    await this.transport.verify()
  }
}
