import { Inject, Injectable } from '@nestjs/common'
import type { ApiEnvironment } from '@tenvero/config'
import { createConnection } from 'node:net'
import { API_ENVIRONMENT } from '../../config/api-environment.js'
import type { DependencyProbe } from '../probe.js'

@Injectable()
export class ClamAvProbe implements DependencyProbe {
  private readonly host: string
  private readonly port: number

  constructor(@Inject(API_ENVIRONMENT) environment: ApiEnvironment) {
    this.host = environment.CLAMAV_HOST
    this.port = environment.CLAMAV_PORT
  }

  check(): Promise<void> {
    return new Promise((resolve, reject) => {
      const socket = createConnection({ host: this.host, port: this.port })
      let response = ''
      let settled = false
      const finish = (error?: Error): void => {
        if (settled) return
        settled = true
        socket.destroy()
        if (error) reject(error)
        else resolve()
      }

      socket.setTimeout(2_000)
      socket.once('connect', () => socket.write('zPING\0'))
      socket.on('data', (chunk) => {
        response += chunk.toString('utf8')
        if (response.includes('PONG')) finish()
      })
      socket.once('timeout', () => finish(new Error('ClamAV request timed out')))
      socket.once('error', finish)
      socket.once('end', () => {
        if (!response.includes('PONG')) finish(new Error('Unexpected ClamAV response'))
      })
    })
  }
}
