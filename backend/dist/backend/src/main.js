"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const config_1 = require("@nestjs/config");
const swagger_1 = require("@nestjs/swagger");
const jwt_1 = require("@nestjs/jwt");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("./database/entities");
const common_1 = require("@nestjs/common");
const helmet_1 = __importDefault(require("helmet"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const express = __importStar(require("express"));
const path = __importStar(require("path"));
const app_module_1 = require("./app.module");
const winston_logger_service_1 = require("./common/services/winston-logger.service");
const validation_pipe_1 = require("./common/pipes/validation.pipe");
const http_exception_filter_1 = require("./common/filters/http-exception.filter");
const transform_interceptor_1 = require("./common/interceptors/transform.interceptor");
const request_id_interceptor_1 = require("./common/interceptors/request-id.interceptor");
let app = null;
let httpServer = null;
async function bootstrap() {
    app = await core_1.NestFactory.create(app_module_1.AppModule, {
        rawBody: true,
        bodyParser: false,
        logger: ['error', 'warn', 'log', 'debug', 'verbose'],
    });
    app.useLogger(new winston_logger_service_1.WinstonLoggerService('Nest'));
    app.useBodyParser('json', { limit: '2mb' });
    app.useBodyParser('urlencoded', { extended: true, limit: '2mb' });
    app.getHttpAdapter().getInstance().set('trust proxy', 1);
    const configService = app.get(config_1.ConfigService);
    const logger = new common_1.Logger('Bootstrap');
    const signals = ['SIGTERM', 'SIGINT'];
    const shutdown = async (signal) => {
        logger.log(`Received ${signal}, starting graceful shutdown...`);
        try {
            httpServer = app.getHttpServer();
            httpServer.close(() => {
                logger.log('HTTP server closed');
            });
            const shutdownTimeout = setTimeout(() => {
                logger.log('Forcing shutdown after timeout');
                process.exit(0);
            }, 30000);
            logger.log('Closing Bull queue connections...');
            const bullQueues = app.get('BullModuleQueues');
            if (bullQueues && bullQueues.length > 0) {
                await Promise.all(bullQueues.map(async (queue) => {
                    try {
                        await queue.close();
                        logger.log(`Closed queue: ${queue.name}`);
                    }
                    catch (queueError) {
                        logger.error(`Error closing queue ${queue?.name}:`, queueError);
                    }
                }));
            }
            logger.log('Closing database connections...');
            const dataSource = app.get('DataSource');
            if (dataSource && dataSource.isInitialized) {
                await dataSource.destroy();
                logger.log('Database connections closed');
            }
            clearTimeout(shutdownTimeout);
            logger.log('Graceful shutdown completed');
            process.exit(0);
        }
        catch (error) {
            logger.error('Error during graceful shutdown', error);
            process.exit(1);
        }
    };
    signals.forEach((signal) => {
        process.on(signal, () => shutdown(signal));
    });
    const apiPrefix = configService.get('app.apiPrefix') || 'api';
    app.setGlobalPrefix(apiPrefix, {
        exclude: [
            { path: 'mcp', method: common_1.RequestMethod.ALL },
            { path: 'oauth/register', method: common_1.RequestMethod.ALL },
            { path: 'register', method: common_1.RequestMethod.ALL },
            { path: 'oauth/authorize', method: common_1.RequestMethod.ALL },
            { path: 'oauth/consent', method: common_1.RequestMethod.ALL },
            { path: 'oauth/token', method: common_1.RequestMethod.ALL },
            { path: 'oauth/revoke', method: common_1.RequestMethod.ALL },
            { path: '.well-known/oauth-authorization-server', method: common_1.RequestMethod.ALL },
            { path: '.well-known/oauth-protected-resource', method: common_1.RequestMethod.ALL },
            { path: '.well-known/oauth-protected-resource/mcp', method: common_1.RequestMethod.ALL },
        ],
    });
    app.use((0, helmet_1.default)());
    app.use((0, cookie_parser_1.default)());
    app.enableCors({
        origin: [...(configService.get('app.corsOrigin') || []), 'https://claude.ai'].filter(Boolean),
        credentials: true,
    });
    const uploadRoot = configService.get('upload.uploadPath') || './uploads';
    const storageProvider = configService.get('storage.provider') || 'local';
    if (storageProvider === 'local') {
        const jwtSecret = configService.get('jwt.secret');
        const jwtService = new jwt_1.JwtService({ secret: jwtSecret });
        const fileOwnerRepos = [
            app.get((0, typeorm_1.getRepositoryToken)(entities_1.DocumentProcessingRequest)),
            app.get((0, typeorm_1.getRepositoryToken)(entities_1.GeneratedReport)),
            app.get((0, typeorm_1.getRepositoryToken)(entities_1.ImportLog)),
        ];
        const escapeLike = (value) => value.replace(/[\\%_]/g, '\\$&');
        app.use('/uploads', async (req, res, next) => {
            if (req.path === '/health' || req.path.startsWith('/health/')) {
                return express.static(path.resolve(uploadRoot))(req, res, next);
            }
            const authHeader = req.headers.authorization;
            const bearer = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
            const cookieToken = req.cookies && (req.cookies['access_token'] || req.cookies['Authentication']);
            const token = bearer || cookieToken;
            if (!token) {
                return res
                    .status(401)
                    .json({ message: 'Unauthorized: Authentication required to access files' });
            }
            let userId;
            try {
                const payload = jwtService.verify(token, { secret: jwtSecret });
                userId = payload.sub || payload.id;
            }
            catch {
                return res.status(401).json({ message: 'Unauthorized: Invalid or expired token' });
            }
            if (!userId) {
                return res.status(401).json({ message: 'Unauthorized: Invalid token' });
            }
            try {
                const fileName = path.basename(decodeURIComponent(req.path));
                if (fileName) {
                    const pattern = `%${escapeLike(fileName)}`;
                    let ownedByUser = false;
                    let existsForAnyone = false;
                    for (const repo of fileOwnerRepos) {
                        const match = await repo.findOne({
                            where: { filePath: (0, typeorm_2.Like)(pattern) },
                            select: ['userId'],
                        });
                        if (match) {
                            existsForAnyone = true;
                            if (match.userId === userId) {
                                ownedByUser = true;
                                break;
                            }
                        }
                    }
                    if (existsForAnyone && !ownedByUser) {
                        return res.status(404).json({ message: 'Not found' });
                    }
                }
            }
            catch {
                return res.status(500).json({ message: 'Unable to authorize file access' });
            }
            express.static(path.resolve(uploadRoot))(req, res, next);
        });
    }
    app.useGlobalPipes(validation_pipe_1.ValidationPipe);
    app.useGlobalFilters(new http_exception_filter_1.AllExceptionsFilter());
    app.useGlobalInterceptors(new transform_interceptor_1.TransformInterceptor(), new request_id_interceptor_1.RequestIdInterceptor());
    const port = configService.get('app.port') || 3000;
    const nodeEnv = configService.get('app.nodeEnv') || 'development';
    const isProduction = nodeEnv === 'production';
    const enableSwagger = !isProduction;
    if (enableSwagger) {
        const config = new swagger_1.DocumentBuilder()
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
        const document = swagger_1.SwaggerModule.createDocument(app, config);
        swagger_1.SwaggerModule.setup(`${apiPrefix}/docs`, app, document);
        logger.log(`Swagger documentation: http://localhost:${port}/${apiPrefix}/docs`);
    }
    else {
        logger.log('Swagger documentation disabled in production');
    }
    await app.listen(port);
    logger.log(`Application is running on: http://localhost:${port}/${apiPrefix}`);
}
bootstrap();
