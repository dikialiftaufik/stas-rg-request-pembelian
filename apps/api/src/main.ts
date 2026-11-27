import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './bootstrap';
import type { ApiEnv } from './config/env.schema';

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  configureApp(app);

  const configService = app.get<ConfigService<ApiEnv, true>>(ConfigService);
  const host = configService.get('HOST', { infer: true });
  const port = configService.get('PORT', { infer: true });

  await app.listen(port, host);
  logger.log(`STAS-RG API berjalan di http://${host}:${String(port)}/api/v1`);
}

void bootstrap();
