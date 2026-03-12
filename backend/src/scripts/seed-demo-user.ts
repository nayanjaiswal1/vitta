import { resolve } from 'path';
import dataSource from '../config/database.config';
import * as bcrypt from 'bcryptjs';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: resolve(__dirname, '../../.env') });

async function runDemoSeed() {
  try {
    console.log('Connecting to database...');
    await dataSource.initialize();
    console.log('Database connection established');

    // Create demo user directly
    const hashedPassword = await bcrypt.hash('demo123', 10);

    await dataSource.query(
      `
      INSERT INTO users (email, password, "firstName", "lastName", "isDemo", "isActive", "emailVerified", role, "subscriptionTier", currency, language, region, "createdAt", "updatedAt")
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW())
      ON CONFLICT (email) DO NOTHING
    `,
      [
        'demo@fms.app',
        hashedPassword,
        'Demo',
        'User',
        true,
        true,
        true,
        'user',
        'premium',
        'USD',
        'en',
        'US',
      ],
    );

    console.log('Demo user created successfully!');
    console.log('\nDemo Account Credentials:');
    console.log('Email: demo@fms.app');
    console.log('Password: demo123');
  } catch (error) {
    console.error('Error seeding demo user:', error);
    process.exit(1);
  } finally {
    await dataSource.destroy();
  }
}

runDemoSeed();
