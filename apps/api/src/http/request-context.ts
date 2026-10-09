import { randomUUID } from 'node:crypto'
import type { NextFunction, Request, Response } from 'express'
import type { PlatformLogger } from '../logging/platform-logger.js'

export type RequestWithId = Request & { requestId?: string }

const validRequestId = /^[A-Za-z0-9._-]{1,128}$/u

export function createRequestContextMiddleware(platformLogger: PlatformLogger) {
  return (request: RequestWithId, response: Response, next: NextFunction): void => {
    const incoming = request.header('x-request-id')
    const requestId = incoming && validRequestId.test(incoming) ? incoming : randomUUID()
    const startedAt = performance.now()

    request.requestId = requestId
    response.setHeader('x-request-id', requestId)
    response.once('finish', () => {
      platformLogger.logger.info(
        {
          requestId,
          method: request.method,
          route: request.originalUrl,
          status: response.statusCode,
          durationMs: Math.max(0, Math.round(performance.now() - startedAt)),
        },
        'request completed',
      )
    })

    next()
  }
}
