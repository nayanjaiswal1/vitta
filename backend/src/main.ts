import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { Logger } from '@nestjs/common';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import * as express from 'express';
import * as path from 'path';
import { AppModule } from './app.module';
import { ValidationPipe } from '@common/pipes/validation.pipe';
import { AllExceptionsFilter } from '@common/filters/http-exception.filter';
import { TransformInterceptor } from '@common/interceptors/transform.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    // Required for Stripe webhook signature verification.
    rawBody: true,
    logger: ['error', 'warn', 'log', 'debug', 'verbose'],
  });

  const configService = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  // Global prefix
  const apiPrefix = configService.get<string>('app.apiPrefix') || 'api';
  app.setGlobalPrefix(apiPrefix);

  // Security
  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({
    origin: configService.get<string>('app.corsOrigin'),
    credentials: true,
  });

  const uploadRoot = configService.get<string>('upload.uploadPath') || './uploads';
  const storageProvider = configService.get<string>('storage.provider') || 'local';

  // SECURITY NOTE: /uploads static serving does not include authorization checks.
  // TODO: Implement middleware to verify user ownership before serving files.
  // Current risk: Anyone with the file URL can access uploaded files without authentication.
  if (storageProvider === 'local') {
    app.use('/uploads', express.static(path.resolve(uploadRoot)));
  }

  // Global pipes, filters, and interceptors
  app.useGlobalPipes(ValidationPipe);
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new TransformInterceptor());

  const port = configService.get<number>('app.port') || 3000;
  const isProduction = configService.get<string>('app.nodeEnv') === 'production';
  const enableSwagger = !isProduction;

  if (enableSwagger) {
    // Swagger documentation
    const config = new DocumentBuilder()
      .setTitle('Finance Management System API')
      .setDescription('Comprehensive API for managing personal and group finances')
      .setVersion('1.0')
      .addBearerAuth()
      .addTag('Authentication')
      .addTag('Accounts')
      .addTag('Transactions')
      .addTag('Budgets')
      .addTag('Groups')
      .addTag('Investments')
      .addTag('Analytics')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup(`${apiPrefix}/docs`, app, document);
    logger.log(`Swagger documentation: http://localhost:${port}/${apiPrefix}/docs`);
  } else {
    logger.log('Swagger documentation disabled in production');
  }

  await app.listen(port);

  logger.log(`Application is running on: http://localhost:${port}/${apiPrefix}`);
}

bootstrap();
