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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const path_1 = require("path");
const database_config_1 = __importDefault(require("../config/database.config"));
const bcrypt = __importStar(require("bcryptjs"));
const dotenv = __importStar(require("dotenv"));
dotenv.config({ path: (0, path_1.resolve)(__dirname, '../../.env') });
async function runDemoSeed() {
    try {
        console.log('Connecting to database...');
        await database_config_1.default.initialize();
        console.log('Database connection established');
        const hashedPassword = await bcrypt.hash('demo123', 10);
        await database_config_1.default.query(`
      INSERT INTO users (email, password, "firstName", "lastName", "isDemo", "isActive", "emailVerified", role, "subscriptionTier", currency, language, region, "createdAt", "updatedAt")
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW())
      ON CONFLICT (email) DO NOTHING
    `, [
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
        ]);
        console.log('Demo user created successfully!');
        console.log('\nDemo Account Credentials:');
        console.log('Email: demo@fms.app');
        console.log('Password: demo123');
    }
    catch (error) {
        console.error('Error seeding demo user:', error);
        process.exit(1);
    }
    finally {
        await database_config_1.default.destroy();
    }
}
runDemoSeed();
//# sourceMappingURL=seed-demo-user.js.map