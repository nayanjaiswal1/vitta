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
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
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
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WinstonLoggerService = void 0;
exports.createLogger = createLogger;
const common_1 = require("@nestjs/common");
const winston = __importStar(require("winston"));
const DailyRotateFile = require("winston-daily-rotate-file");
const path = __importStar(require("path"));
let WinstonLoggerService = class WinstonLoggerService {
    constructor(context) {
        this.context = context;
        this.logger = this.createLogger();
    }
    createLogger() {
        const isDevelopment = process.env.NODE_ENV !== 'production';
        const logLevel = process.env.LOG_LEVEL || (isDevelopment ? 'debug' : 'info');
        const logFormat = winston.format.combine(winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), winston.format.errors({ stack: true }), winston.format.splat(), winston.format.json());
        const consoleFormat = winston.format.combine(winston.format.colorize(), winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), winston.format.printf(({ timestamp, level, message, context, trace, ...meta }) => {
            const ctx = context ? `[${context}] ` : '';
            const metaStr = Object.keys(meta).length ? `\n${JSON.stringify(meta, null, 2)}` : '';
            const traceStr = trace ? `\n${trace}` : '';
            return `${timestamp} ${level}: ${ctx}${message}${metaStr}${traceStr}`;
        }));
        const transports = [];
        transports.push(new winston.transports.Console({
            format: isDevelopment ? consoleFormat : logFormat,
        }));
        if (!isDevelopment) {
            transports.push(new DailyRotateFile({
                filename: path.join('logs', 'application-%DATE%.log'),
                datePattern: 'YYYY-MM-DD',
                zippedArchive: true,
                maxSize: '20m',
                maxFiles: '14d',
                format: logFormat,
            }));
            transports.push(new DailyRotateFile({
                filename: path.join('logs', 'error-%DATE%.log'),
                datePattern: 'YYYY-MM-DD',
                zippedArchive: true,
                maxSize: '20m',
                maxFiles: '30d',
                level: 'error',
                format: logFormat,
            }));
            transports.push(new DailyRotateFile({
                filename: path.join('logs', 'warn-%DATE%.log'),
                datePattern: 'YYYY-MM-DD',
                zippedArchive: true,
                maxSize: '20m',
                maxFiles: '14d',
                level: 'warn',
                format: logFormat,
            }));
        }
        return winston.createLogger({
            level: logLevel,
            format: logFormat,
            transports,
            exitOnError: false,
        });
    }
    log(message, context) {
        this.logger.info(String(message), { context: context || this.context });
    }
    error(message, trace, context) {
        this.logger.error(String(message), {
            context: context || this.context,
            trace,
        });
    }
    warn(message, context) {
        this.logger.warn(String(message), { context: context || this.context });
    }
    debug(message, context) {
        this.logger.debug(String(message), { context: context || this.context });
    }
    verbose(message, context) {
        this.logger.verbose(String(message), { context: context || this.context });
    }
    setContext(context) {
        this.context = context;
    }
    getWinstonLogger() {
        return this.logger;
    }
    logWithMeta(level, message, meta) {
        this.logger.log(level, message, { ...meta, context: this.context });
    }
    logHttpRequest(method, url, statusCode, duration) {
        this.logger.info('HTTP Request', {
            context: 'HTTP',
            method,
            url,
            statusCode,
            duration: `${duration}ms`,
        });
    }
    logDatabaseQuery(query, duration, error) {
        if (error) {
            this.logger.error('Database Query Failed', {
                context: 'Database',
                query,
                duration: `${duration}ms`,
                error: error.message,
            });
        }
        else {
            this.logger.debug('Database Query', {
                context: 'Database',
                query,
                duration: `${duration}ms`,
            });
        }
    }
};
exports.WinstonLoggerService = WinstonLoggerService;
exports.WinstonLoggerService = WinstonLoggerService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [String])
], WinstonLoggerService);
function createLogger(context) {
    return new WinstonLoggerService(context);
}
//# sourceMappingURL=winston-logger.service.js.map