"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const typeorm_1 = require("typeorm");
const database_config_1 = require("../config/database.config");
const default_categories_seed_1 = require("../database/seeds/default-categories.seed");
async function main() {
    console.log('🌱 Seeding default categories...\n');
    const dataSource = new typeorm_1.DataSource({
        ...database_config_1.dataSourceOptions,
        synchronize: false,
    });
    try {
        await dataSource.initialize();
        console.log('✅ Database connected\n');
        await (0, default_categories_seed_1.seedDefaultCategories)(dataSource);
        console.log('\n✅ Default categories seeded successfully!');
        console.log('\n📝 Summary:');
        console.log('   - Income categories: 6');
        console.log('   - Expense categories: 15 parents + ~30 subcategories');
        console.log('   - All categories are global (userId: null)');
        console.log('   - Users can still create their own custom categories\n');
    }
    catch (error) {
        console.error('❌ Error seeding categories:', error);
        process.exit(1);
    }
    finally {
        await dataSource.destroy();
    }
}
main();
//# sourceMappingURL=seed-default-categories.js.map