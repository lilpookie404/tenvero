import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common'
import type { ProblemDetails } from '@tenvero/contracts'
import type { Response } from 'express'
import type { PlatformLogger } from '../logging/platform-logger.js'
import type { RequestWithId } from './request-context.js'

type ExceptionBody = {
  code?: unknown
  detail?: unknown
  error?: unknown
  errors?: unknown
  message?: unknown
  title?: unknown
}

function exceptionBody(exception: HttpException): ExceptionBody {
  const response = exception.getResponse()
  return typeof response === 'object' && response !== null ? response : {}
}

function titleForStatus(status: number): string {
  const enumName = HttpStatus[status] ?? 'ERROR'
  return enumName
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function codeForStatus(status: number): string {
  const enumName = HttpStatus[status]
  return typeof enumName === 'string' ? enumName : 'HTTP_ERROR'
}

function fieldErrors(value: unknown): Record<string, string[]> | undefined {
  if (!value || typeof value !== 'object') return undefined

  const entries = Object.entries(value).filter(
    (entry): entry is [string, string[]] =>
      Array.isArray(entry[1]) && entry[1].every((message) => typeof message === 'string'),
  )
  return entries.length > 0 ? Object.fromEntries(entries) : undefined
}

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  constructor(private readonly platformLogger: PlatformLogger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp()
    const request = http.getRequest<RequestWithId>()
    const response = http.getResponse<Response>()
    const isHttpException = exception instanceof HttpException
    const status = isHttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR
    const body = isHttpException ? exceptionBody(exception) : {}
    const requestId = request.requestId ?? randomFallbackRequestId(response)

    const problem: ProblemDetails = {
      type: 'about:blank',
      title: typeof body.title === 'string' ? body.title : titleForStatus(status),
      status,
      code: typeof body.code === 'string' ? body.code : codeForStatus(status),
      instance: request.originalUrl,
      requestId,
      timestamp: new Date().toISOString(),
    }

    const errors = fieldErrors(body.errors)
    if (errors) problem.errors = errors

    if (status === 500) {
      problem.detail = 'An unexpected error occurred.'
      this.platformLogger.logger.error(
        { requestId, errorName: exception instanceof Error ? exception.name : 'UnknownError' },
        'request failed',
      )
    } else if (typeof body.detail === 'string') {
      problem.detail = body.detail
    }

    response.status(status).type('application/problem+json').send(problem)
  }
}

function randomFallbackRequestId(response: Response): string {
  const existing = response.getHeader('x-request-id')
  return typeof existing === 'string' ? existing : 'request-id-unavailable'
}
