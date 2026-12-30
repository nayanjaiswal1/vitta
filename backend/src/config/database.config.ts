import { registerAs } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { DataSource, DataSourceOptions } from 'typeorm';
import * as path from 'path';
import { SnakeNamingStrategy } from '../database/common/naming-strategy';

const baseOptions = (): DataSourceOptions => ({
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
  // null in a where means IS NULL (it used to be dropped, matching every row); undefined = no filter.
  invalidWhereValuesBehavior: { null: 'sql-null', undefined: 'ignore' },
  logging:
    process.env.NODE_ENV === 'development' ? ['error', 'warn', 'migration', 'schema'] : ['error'],
  namingStrategy: new SnakeNamingStrategy(),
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

export const databaseConfig = registerAs('database', (): TypeOrmModuleOptions => baseOptions());

export const dataSourceOptions: DataSourceOptions = baseOptions();

const dataSource = new DataSource(dataSourceOptions);
export default dataSource;
