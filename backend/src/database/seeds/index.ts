import { DataSource } from 'typeorm';
import { seedSubscriptionPlans } from './subscription-plans.seed';
import { seedAddonCatalog } from './addon-catalog.seed';

export async function runAllSeeds(dataSource: DataSource): Promise<void> {
  console.log('🌱 Starting database seeding...\n');

  try {
    // Seed subscription plans
    console.log('📦 Seeding subscription plans...');
    await seedSubscriptionPlans(dataSource);
    console.log('');

    // Seed addon catalog
    console.log('📦 Seeding addon catalog...');
    await seedAddonCatalog(dataSource);
    console.log('');

    console.log('✅ All seeds completed successfully!');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    throw error;
  }
}

// CLI runner
if (require.main === module) {
  // Import data source configuration
  import('../../config/database.config').then(async (module) => {
    const AppDataSource = module.default;
    try {
      await AppDataSource.initialize();
      console.log('Database connection established');

      await runAllSeeds(AppDataSource);

      await AppDataSource.destroy();
      console.log('Database connection closed');

      process.exit(0);
    } catch (error) {
      console.error('Seeding error:', error);
      process.exit(1);
    }
  });
}
