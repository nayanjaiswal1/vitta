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
const entities_1 = require("../database/entities");
const database_config_1 = require("../config/database.config");
async function promoteToAdmin() {
    const email = process.argv[2];
    if (!email) {
        console.error('Usage: ts-node promote-to-admin.ts <email>');
        process.exit(1);
    }
    const dataSource = new typeorm_1.DataSource(database_config_1.dataSourceOptions);
    try {
        await dataSource.initialize();
        const userRepository = dataSource.getRepository(entities_1.User);
        const user = await userRepository.findOne({ where: { email } });
        if (!user) {
            console.error(`No user found with email: ${email}`);
            process.exit(1);
        }
        user.role = entities_1.UserRole.ADMIN;
        user.isActive = true;
        user.emailVerified = true;
        await userRepository.save(user);
        console.log(`✅ ${email} is now an admin (role=${user.role}).`);
    }
    finally {
        await dataSource.destroy();
    }
}
promoteToAdmin();
//# sourceMappingURL=promote-to-admin.js.map