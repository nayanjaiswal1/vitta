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
import { RequestIdInterceptor } from '@common/interceptors/request-id.interceptor';

// Track app instance and HTTP server for graceful shutdown
let app: any = null;
let httpServer: any = null;

async function bootstrap() {
  app = await NestFactory.create(AppModule, {
    // Required for Stripe webhook signature verification.
    rawBody: true,
    logger: ['error', 'warn', 'log', 'debug', 'verbose'],
  });

  const configService = app.get(ConfigService) as ConfigService;
  const logger = new Logger('Bootstrap');

  // Graceful shutdown handling
  const signals: NodeJS.Signals[] = ['SIGTERM', 'SIGINT'];

  const shutdown = async (signal: NodeJS.Signals) => {
    logger.log(`Received ${signal}, starting graceful shutdown...`);

    try {
      // Close HTTP server (stop accepting new connections)
      httpServer = app.getHttpServer();
      httpServer.close(() => {
        logger.log('HTTP server closed');
      });

      // Allow in-flight requests to complete (with timeout)
      const shutdownTimeout = setTimeout(() => {
        logger.log('Forcing shutdown after timeout');
        process.exit(0);
      }, 30000); // 30 second timeout

      // Close Bull queue connections
      logger.log('Closing Bull queue connections...');
      const bullQueues = app.get('BullModuleQueues');
      if (bullQueues && bullQueues.length > 0) {
        await Promise.all(
          bullQueues.map(async (queue: any) => {
            try {
              await queue.close();
              logger.log(`Closed queue: ${queue.name}`);
            } catch (queueError) {
              logger.error(`Error closing queue ${queue?.name}:`, queueError);
            }
          }),
        );
      }

      // Close database connections
      logger.log('Closing database connections...');
      const dataSource = app.get('DataSource');
      if (dataSource && dataSource.isInitialized) {
        await dataSource.destroy();
        logger.log('Database connections closed');
      }

      clearTimeout(shutdownTimeout);
      logger.log('Graceful shutdown completed');
      process.exit(0);
    } catch (error) {
      logger.error('Error during graceful shutdown', error);
      process.exit(1);
    }
  };

  signals.forEach((signal) => {
    process.on(signal, () => shutdown(signal));
  });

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

  // Secure file serving with authentication check
  if (storageProvider === 'local') {
    app.use(
      '/uploads',
      (req: express.Request, res: express.Response, next: express.NextFunction) => {
        // Skip auth check for health check endpoints
        if (req.path === '/health' || req.path.startsWith('/health/')) {
          return express.static(path.resolve(uploadRoot))(req, res, next);
        }

        // Check for authentication token/cookie
        const authHeader = req.headers.authorization;
        const hasSessionCookie =
          req.cookies && (req.cookies['access_token'] || req.cookies['Authentication']);

        if (!authHeader && !hasSessionCookie) {
          return res
            .status(401)
            .json({ message: 'Unauthorized: Authentication required to access files' });
        }

        // Serve the file
        express.static(path.resolve(uploadRoot))(req, res, next);
      },
    );
  }

  // Global pipes, filters, and interceptors
  app.useGlobalPipes(ValidationPipe);
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new TransformInterceptor(), new RequestIdInterceptor());

  const port = configService.get<number>('app.port') || 3000;
  const nodeEnv = configService.get<string>('app.nodeEnv') || 'development';
  const isProduction = nodeEnv === 'production';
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
