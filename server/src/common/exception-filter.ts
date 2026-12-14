import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AppError } from './errors';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('API');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const traceId = (request as Request & { traceId?: string }).traceId ?? 'no-trace';

    if (exception instanceof AppError) {
      response.status(exception.status).json({
        code: exception.code, message: exception.message, details: exception.details, traceId,
      });
      return;
    }
    if (exception instanceof HttpException) {
      response.status(exception.getStatus()).json({
        code: 'HTTP_ERROR', message: exception.message, traceId,
      });
      return;
    }

    // Never leak internals or PII to the client.
    this.logger.error(`Unhandled error [${traceId}]: ${exception instanceof Error ? exception.message : 'unknown'}`);
    response.status(500).json({ code: 'INTERNAL_ERROR', message: 'An unexpected error occurred', traceId });
  }
}
