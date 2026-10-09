import { Controller, Get, Inject } from '@nestjs/common'
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger'
import type { ApiEnvironment } from '@tenvero/config'
import type { ServiceMetadata } from '@tenvero/contracts'
import { API_ENVIRONMENT } from '../config/api-environment.js'

@ApiTags('platform')
@Controller('meta')
export class MetadataController {
  constructor(@Inject(API_ENVIRONMENT) private readonly environment: ApiEnvironment) {}

  @Get()
  @ApiOperation({ summary: 'Return API build and runtime metadata' })
  @ApiOkResponse({
    schema: {
      type: 'object',
      required: ['name', 'product', 'version', 'environment', 'node'],
      properties: {
        name: { type: 'string', example: 'tenvero-api' },
        product: { type: 'string', enum: ['Tenvero'] },
        version: { type: 'string' },
        environment: { type: 'string', enum: ['development', 'test', 'staging', 'production'] },
        node: { type: 'string' },
      },
    },
  })
  metadata(): ServiceMetadata {
    return {
      name: 'tenvero-api',
      product: 'Tenvero',
      version: this.environment.APP_VERSION,
      environment: this.environment.NODE_ENV,
      node: process.version,
    }
  }
}
