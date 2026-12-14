import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import type { Request, Response, NextFunction } from 'express';
import { AppModule } from './app.module';
import { config } from './common/config';
import { AllExceptionsFilter } from './common/exception-filter';
import { seed } from './common/seed';

async function bootstrap() {
  seed();
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.use(helmet());
  app.enableCors({ origin: config.corsOrigins, credentials: true });
  app.use((request: Request, _response: Response, next: NextFunction) => {
    (request as Request & { traceId: string }).traceId = randomUUID();
    next();
  });
  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new AllExceptionsFilter());
  await app.listen(config.port);
  console.log(`[api] ready on http://localhost:${config.port}/api/v1`);
}

void bootstrap();
