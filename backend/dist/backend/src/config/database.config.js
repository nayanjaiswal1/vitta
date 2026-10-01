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
Object.defineProperty(exports, "__esModule", { value: true });
exports.dataSourceOptions = exports.databaseConfig = void 0;
const config_1 = require("@nestjs/config");
const typeorm_1 = require("typeorm");
const path = __importStar(require("path"));
const naming_strategy_1 = require("../database/common/naming-strategy");
const baseOptions = () => ({
    type: 'postgres',
    host: process.env.DATABASE_HOST || 'localhost',
    port: parseInt(process.env.DATABASE_PORT || '5432', 10),
    username: process.env.DATABASE_USER || 'fms_user',
    password: process.env.DATABASE_PASSWORD || 'fms_password',
    database: process.env.DATABASE_NAME || 'fms_db',
    entities: [path.join(__dirname, '../database/entities/**/*.entity{.ts,.js}')],
    subscribers: [path.join(__dirname, '../database/subscribers/**/*.subscriber{.ts,.js}')],
    migrations: [path.join(__dirname, '../database/migrations/**/*{.ts,.js}')],
    migrationsRun: false,
    migrationsTableName: 'typeorm_migrations',
    synchronize: false,
    logging: process.env.NODE_ENV === 'development' ? ['error', 'warn', 'migration', 'schema'] : ['error'],
    namingStrategy: new naming_strategy_1.SnakeNamingStrategy(),
    ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false,
    extra: {
        max: parseInt(process.env.DATABASE_POOL_MAX || '20', 10),
        min: parseInt(process.env.DATABASE_POOL_MIN || '2', 10),
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 5000,
        statement_timeout: parseInt(process.env.DATABASE_STATEMENT_TIMEOUT_MS || '30000', 10),
        application_name: 'fms-backend',
    },
});
exports.databaseConfig = (0, config_1.registerAs)('database', () => baseOptions());
exports.dataSourceOptions = baseOptions();
const dataSource = new typeorm_1.DataSource(exports.dataSourceOptions);
exports.default = dataSource;
