import { config } from 'dotenv';
import { resolve } from 'path';
import { seedDemoUser } from '../database/seeds/demo-user.seed';
import dataSource from '../config/database.config';

// Load environment variables
config({ path: resolve(__dirname, '../../.env') });

async function runDemoSeed() {
  try {
    console.log('Connecting to database...');
    await dataSource.initialize();
    console.log('Database connection established');

    await seedDemoUser(dataSource);

    console.log('Demo user seed completed successfully!');
  } catch (error) {
    console.error('Error seeding demo user:', error);
    process.exit(1);
  } finally {
    await dataSource.destroy();
  }
}

runDemoSeed();
