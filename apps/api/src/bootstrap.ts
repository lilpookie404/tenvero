import type { INestApplication } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { DocumentBuilder, SwaggerModule, type OpenAPIObject } from '@nestjs/swagger'
import type { ApiEnvironment } from '@tenvero/config'
import { AppModule } from './app.module.js'
import { API_ENVIRONMENT } from './config/api-environment.js'
import { ProblemDetailsFilter } from './http/problem-details.filter.js'
import { createRequestContextMiddleware } from './http/request-context.js'
import { PlatformLogger } from './logging/platform-logger.js'

export function configureApplication(app: INestApplication): OpenAPIObject {
  const environment = app.get<ApiEnvironment>(API_ENVIRONMENT)
  const logger = app.get(PlatformLogger)
  const express = app.getHttpAdapter().getInstance() as { disable(name: string): void }

  express.disable('x-powered-by')
  app.use(createRequestContextMiddleware(logger))
  app.useGlobalFilters(new ProblemDetailsFilter(logger))
  app.setGlobalPrefix('api/v1')
  app.enableCors({
    origin: [environment.WEB_ORIGIN],
    methods: ['GET', 'HEAD', 'OPTIONS'],
    credentials: true,
  })
  app.enableShutdownHooks()

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Tenvero API')
      .setDescription('Tenvero platform API')
      .setVersion(environment.APP_VERSION)
      .build(),
  )
  SwaggerModule.setup('api/docs', app, document, {
    jsonDocumentUrl: 'api/openapi.json',
  })

  return document
}

export async function createApplication(): Promise<INestApplication> {
  return NestFactory.create(AppModule, { logger: false })
}
