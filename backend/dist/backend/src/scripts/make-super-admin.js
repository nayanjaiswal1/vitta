#!/usr/bin/env ts-node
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
const path_1 = require("path");
const dotenv = __importStar(require("dotenv"));
dotenv.config({ path: (0, path_1.resolve)(__dirname, '../../.env') });
const typeorm_1 = require("typeorm");
const database_config_1 = require("../config/database.config");
const EMAIL = '219388445+nayanjaiswal1@users.noreply.github.com';
async function makeSuperAdmin() {
    console.log('\n🔐 Making Super Admin...\n');
    const dataSource = new typeorm_1.DataSource(database_config_1.dataSourceOptions);
    try {
        console.log('📡 Connecting to database...');
        await dataSource.initialize();
        console.log('✅ Connected to database\n');
        const result = await dataSource.query(`UPDATE users SET
        role = 'admin',
        "subscriptionTier" = 'enterprise',
        "emailVerified" = true,
        "isActive" = true
      WHERE email = $1
      RETURNING *`, [EMAIL]);
        if (result.length === 0) {
            console.log(`❌ User with email ${EMAIL} not found.`);
            console.log('Please register this user first or check the email address.');
            process.exit(1);
        }
        const user = result[0];
        console.log('✅ User upgraded to Super Admin successfully!\n');
        console.log('📋 Admin User Details:');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log(`📧 Email:      ${user.email || EMAIL}`);
        console.log(`👤 Name:       ${user.firstName || ''} ${user.lastName || ''}`);
        console.log(`🔑 Role:       ${(user.role || 'admin').toUpperCase()}`);
        console.log(`💎 Tier:       ${(user.subscriptionTier || 'enterprise').toUpperCase()}`);
        console.log(`✉️  Verified:   ${user.emailVerified ? 'Yes' : 'No'}`);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('\n🎉 Done!\n');
    }
    catch (error) {
        console.error('\n❌ Error:', error.message);
        process.exit(1);
    }
    finally {
        await dataSource.destroy();
    }
}
makeSuperAdmin();
//# sourceMappingURL=make-super-admin.js.map