import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common'
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger'
import type { ReadinessResponse } from '@tenvero/contracts'
import { ReadinessService } from './readiness.service.js'

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(@Inject(ReadinessService) private readonly readiness: ReadinessService) {}

  @Get('live')
  @ApiOperation({ summary: 'Confirm the API process is live' })
  @ApiOkResponse({
    schema: {
      type: 'object',
      required: ['status'],
      properties: { status: { type: 'string', enum: ['ok'] } },
    },
  })
  live(): { status: 'ok' } {
    return { status: 'ok' }
  }

  @Get('ready')
  @ApiOperation({ summary: 'Check all required platform dependencies' })
  @ApiOkResponse({
    description: 'All dependencies are available',
    schema: {
      type: 'object',
      required: ['status', 'checks'],
      properties: {
        status: { type: 'string', enum: ['ready'] },
        checks: {
          type: 'object',
          required: ['database', 'redis', 'objectStorage', 'smtp', 'malwareScanner'],
          properties: Object.fromEntries(
            ['database', 'redis', 'objectStorage', 'smtp', 'malwareScanner'].map((name) => [
              name,
              {
                type: 'object',
                required: ['status'],
                properties: {
                  status: { type: 'string', enum: ['up', 'down'] },
                  latencyMs: { type: 'number', minimum: 0 },
                  message: { type: 'string' },
                },
              },
            ]),
          ),
        },
      },
    },
  })
  @ApiServiceUnavailableResponse({
    description: 'One or more dependencies are unavailable',
    content: {
      'application/problem+json': {
        schema: {
          type: 'object',
          required: ['type', 'title', 'status', 'code', 'requestId', 'timestamp'],
          properties: {
            type: { type: 'string' },
            title: { type: 'string' },
            status: { type: 'integer', enum: [503] },
            code: { type: 'string', enum: ['DEPENDENCIES_UNAVAILABLE'] },
            detail: { type: 'string' },
            instance: { type: 'string' },
            requestId: { type: 'string' },
            timestamp: { type: 'string', format: 'date-time' },
            errors: {
              type: 'object',
              additionalProperties: { type: 'array', items: { type: 'string' } },
            },
          },
        },
      },
    },
  })
  async ready(): Promise<ReadinessResponse> {
    const readiness = await this.readiness.check()

    if (readiness.status === 'unready') {
      const errors = Object.fromEntries(
        Object.entries(readiness.checks)
          .filter(([, check]) => check.status === 'down')
          .map(([name, check]) => [name, [check.message ?? 'Dependency unavailable']]),
      )
      throw new ServiceUnavailableException({
        title: 'Dependencies Unavailable',
        code: 'DEPENDENCIES_UNAVAILABLE',
        detail: 'One or more required platform dependencies are unavailable.',
        errors,
      })
    }

    return readiness
  }
}
