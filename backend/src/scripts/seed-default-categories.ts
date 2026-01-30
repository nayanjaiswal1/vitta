import { DataSource } from 'typeorm';
import { dataSourceOptions } from '../config/database.config';
import { seedDefaultCategories } from '../database/seeds/default-categories.seed';

async function main() {
  console.log('🌱 Seeding default categories...\n');

  const dataSource = new DataSource({
    ...dataSourceOptions,
    synchronize: false, // Don't sync schema, just use existing tables
  });

  try {
    await dataSource.initialize();
    console.log('✅ Database connected\n');

    await seedDefaultCategories(dataSource);

    console.log('\n✅ Default categories seeded successfully!');
    console.log('\n📝 Summary:');
    console.log('   - Income categories: 6');
    console.log('   - Expense categories: 15 parents + ~30 subcategories');
    console.log('   - All categories are global (userId: null)');
    console.log('   - Users can still create their own custom categories\n');
  } catch (error) {
    console.error('❌ Error seeding categories:', error);
    process.exit(1);
  } finally {
    await dataSource.destroy();
  }
}

main();
