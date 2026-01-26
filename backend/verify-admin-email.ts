import { DataSource } from 'typeorm';
import { config } from 'dotenv';
import { join } from 'path';

config({ path: join(__dirname, '.env') });

const dataSource = new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || '5432'),
  username: process.env.DATABASE_USER || 'fms_user',
  password: process.env.DATABASE_PASSWORD || 'fms_password',
  database: process.env.DATABASE_NAME || 'fms_db',
  entities: [join(__dirname, 'src/database/entities/*.entity.{ts,js}')],
  synchronize: false,
});

async function verifyAdminEmail() {
  try {
    await dataSource.initialize();
    console.log('Connected to database');

    await dataSource.query(
      `UPDATE users SET "emailVerified" = true WHERE email = 'admin@fms.com'`
    );

    console.log('✅ Email verified for admin@fms.com');

    await dataSource.destroy();
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

verifyAdminEmail();
