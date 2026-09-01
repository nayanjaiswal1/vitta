"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const typeorm_1 = require("typeorm");
const database_config_1 = require("../../config/database.config");
const default_categories_seed_1 = require("./default-categories.seed");
const default_tags_seed_1 = require("./default-tags.seed");
const admin_user_seed_1 = require("./admin-user.seed");
async function runSeeds() {
    console.log('Starting database seeding...');
    const dataSource = new typeorm_1.DataSource(database_config_1.dataSourceOptions);
    await dataSource.initialize();
    try {
        await (0, default_categories_seed_1.seedDefaultCategories)(dataSource);
        await (0, default_tags_seed_1.seedDefaultTags)(dataSource);
        if (process.env.SEED_ADMIN === 'true') {
            await (0, admin_user_seed_1.seedAdminUser)(dataSource);
        }
        else {
            console.log('⚠️  Skipping admin user seed (set SEED_ADMIN=true to enable)');
            console.log('💡 You can create an admin user manually with: npm run create-admin');
        }
        console.log('All seeds completed successfully');
    }
    catch (error) {
        console.error('Error seeding database:', error);
        process.exit(1);
    }
    finally {
        await dataSource.destroy();
    }
}
runSeeds();
//# sourceMappingURL=run-seeds.js.map