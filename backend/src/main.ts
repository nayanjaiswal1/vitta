import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository, Like, ObjectLiteral } from 'typeorm';
import { DocumentProcessingRequest, GeneratedReport, ImportLog } from '@database/entities';
import { Logger, RequestMethod } from '@nestjs/common';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import * as express from 'express';
import * as path from 'path';
import { AppModule } from './app.module';
import { WinstonLoggerService } from '@common/services/winston-logger.service';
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
    // Disabled so we can raise the default json/urlencoded body limit below — an MCP
    // client bulk-importing a whole parsed statement can exceed Express's 100kb default.
    bodyParser: false,
    logger: ['error', 'warn', 'log', 'debug', 'verbose'],
  });
  // Console + rotating files in logs/ (errors with stack traces land in error-<date>.log).
  app.useLogger(new WinstonLoggerService('Nest'));
  app.useBodyParser('json', { limit: '2mb' });
  app.useBodyParser('urlencoded', { extended: true, limit: '2mb' });

  // Trust exactly one reverse-proxy hop (the gateway terminates TLS and forwards
  // plain HTTP internally) so req.protocol reflects the client-facing https, not the
  // internal http. Without this, every URL the MCP OAuth endpoints advertise in
  // .well-known metadata comes out as http://, which OAuth 2.1 / MCP clients reject.
  app.getHttpAdapter().getInstance().set('trust proxy', 1);
  // Express 5 defaults to 'simple', which drops ?a[]=1 and ?a[b]=1.
  app.getHttpAdapter().getInstance().set('query parser', 'extended');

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

  // Global prefix — excludes the spec-compliant MCP transport and its OAuth flow, since
  // an MCP client (Claude Desktop, claude.ai) expects these at the bare paths it's told
  // to use, not prefixed under /api.
  const apiPrefix = configService.get<string>('app.apiPrefix') || 'api';
  app.setGlobalPrefix(apiPrefix, {
    exclude: [
      { path: 'mcp', method: RequestMethod.ALL },
      { path: 'oauth/register', method: RequestMethod.ALL },
      // Alias some MCP/OAuth clients hit by convention instead of registration_endpoint.
      { path: 'register', method: RequestMethod.ALL },
      { path: 'oauth/authorize', method: RequestMethod.ALL },
      { path: 'oauth/consent', method: RequestMethod.ALL },
      { path: 'oauth/consent/details', method: RequestMethod.ALL },
      { path: 'oauth/consent/deny', method: RequestMethod.ALL },
      { path: 'agent-setup.md', method: RequestMethod.ALL },
      { path: 'oauth/token', method: RequestMethod.ALL },
      { path: 'oauth/revoke', method: RequestMethod.ALL },
      { path: '.well-known/oauth-authorization-server', method: RequestMethod.ALL },
      { path: '.well-known/oauth-protected-resource', method: RequestMethod.ALL },
      { path: '.well-known/oauth-protected-resource/mcp', method: RequestMethod.ALL },
    ],
  });

  // Security
  app.use(helmet());
  app.use(cookieParser());
  // claude.ai's remote MCP connector runs in the browser and needs its own CORS
  // grant alongside the app's own frontend origin (independent of and in addition to
  // the MCP endpoints' bearer-token auth, which CORS doesn't affect either way).
  app.enableCors({
    origin: [...(configService.get<string[]>('app.corsOrigin') || []), 'https://claude.ai'].filter(
      Boolean,
    ),
    credentials: true,
  });

  const uploadRoot = configService.get<string>('upload.uploadPath') || './uploads';
  const storageProvider = configService.get<string>('storage.provider') || 'local';

  // Secure file serving with authentication + per-file ownership check
  if (storageProvider === 'local') {
    const jwtSecret = configService.get<string>('jwt.secret');
    const jwtService = new JwtService({ secret: jwtSecret });

    // Files are stored flat (not namespaced by user), so ownership is resolved
    // from the DB record that references the file path. Each of these entities
    // carries { userId, filePath }.
    const fileOwnerRepos: Repository<ObjectLiteral>[] = [
      app.get(getRepositoryToken(DocumentProcessingRequest)),
      app.get(getRepositoryToken(GeneratedReport)),
      app.get(getRepositoryToken(ImportLog)),
    ];

    // Escape LIKE wildcards so a requested filename can't broaden the match.
    const escapeLike = (value: string): string => value.replace(/[\\%_]/g, '\\$&');

    app.use(
      '/uploads',
      async (req: express.Request, res: express.Response, next: express.NextFunction) => {
        // Skip auth check for health check endpoints
        if (req.path === '/health' || req.path.startsWith('/health/')) {
          return express.static(path.resolve(uploadRoot))(req, res, next);
        }

        // Extract a bearer token from the Authorization header or session cookie.
        const authHeader = req.headers.authorization;
        const bearer =
          authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
        const cookieToken =
          req.cookies && (req.cookies['access_token'] || req.cookies['Authentication']);
        const token = bearer || cookieToken;

        if (!token) {
          return res
            .status(401)
            .json({ message: 'Unauthorized: Authentication required to access files' });
        }

        // Verify the token's signature and expiry — presence alone is not enough.
        let userId: string | undefined;
        try {
          const payload = jwtService.verify(token, { secret: jwtSecret });
          userId = payload.sub || payload.id;
        } catch {
          return res.status(401).json({ message: 'Unauthorized: Invalid or expired token' });
        }

        if (!userId) {
          return res.status(401).json({ message: 'Unauthorized: Invalid token' });
        }

        // Enforce per-file ownership. The on-disk filename is unique (multer
        // prefixes a timestamp + random suffix). If any record references this
        // file, the requester must own it; files with no owning record (e.g.
        // non-user assets) fall through to the authenticated caller.
        try {
          const fileName = path.basename(decodeURIComponent(req.path));
          if (fileName) {
            const pattern = `%${escapeLike(fileName)}`;
            let ownedByUser = false;
            let existsForAnyone = false;
            for (const repo of fileOwnerRepos) {
              const match = await repo.findOne({
                where: { filePath: Like(pattern) },
                select: { userId: true },
              });
              if (match) {
                existsForAnyone = true;
                if (match.userId === userId) {
                  ownedByUser = true;
                  break;
                }
              }
            }
            // Respond as 404 (not 403) so we don't disclose another user's file.
            if (existsForAnyone && !ownedByUser) {
              return res.status(404).json({ message: 'Not found' });
            }
          }
        } catch {
          // Fail closed if the ownership lookup cannot complete.
          return res.status(500).json({ message: 'Unable to authorize file access' });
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
