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
exports.runAllSeeds = runAllSeeds;
const subscription_plans_seed_1 = require("./subscription-plans.seed");
const addon_catalog_seed_1 = require("./addon-catalog.seed");
async function runAllSeeds(dataSource) {
    console.log('🌱 Starting database seeding...\n');
    try {
        console.log('📦 Seeding subscription plans...');
        await (0, subscription_plans_seed_1.seedSubscriptionPlans)(dataSource);
        console.log('');
        console.log('📦 Seeding addon catalog...');
        await (0, addon_catalog_seed_1.seedAddonCatalog)(dataSource);
        console.log('');
        console.log('✅ All seeds completed successfully!');
    }
    catch (error) {
        console.error('❌ Seeding failed:', error);
        throw error;
    }
}
if (require.main === module) {
    Promise.resolve().then(() => __importStar(require('../../config/database.config'))).then(async (module) => {
        const AppDataSource = module.default;
        try {
            await AppDataSource.initialize();
            console.log('Database connection established');
            await runAllSeeds(AppDataSource);
            await AppDataSource.destroy();
            console.log('Database connection closed');
            process.exit(0);
        }
        catch (error) {
            console.error('Seeding error:', error);
            process.exit(1);
        }
    });
}
//# sourceMappingURL=index.js.map