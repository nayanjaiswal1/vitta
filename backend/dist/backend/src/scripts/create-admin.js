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
const bcrypt = __importStar(require("bcryptjs"));
const entities_1 = require("../database/entities");
const database_config_1 = require("../config/database.config");
const readline = __importStar(require("readline"));
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});
function question(query) {
    return new Promise((resolve) => rl.question(query, resolve));
}
function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}
function validatePassword(password) {
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return passwordRegex.test(password);
}
async function createAdminUser() {
    console.log('\n🔐 Admin User Creation Tool\n');
    console.log('This tool will help you create an admin user for your Finance Management System.\n');
    const dataSource = new typeorm_1.DataSource(database_config_1.dataSourceOptions);
    try {
        console.log('📡 Connecting to database...');
        await dataSource.initialize();
        console.log('✅ Connected to database\n');
        const userRepository = dataSource.getRepository(entities_1.User);
        let email = '';
        while (!email) {
            email = await question('Enter admin email: ');
            if (!validateEmail(email)) {
                console.log('❌ Invalid email format. Please try again.');
                email = '';
            }
            else {
                const existingUser = await userRepository.findOne({ where: { email } });
                if (existingUser) {
                    if (existingUser.role === entities_1.UserRole.ADMIN) {
                        console.log('❌ An admin user with this email already exists.');
                        const upgrade = await question('Do you want to reset this admin password? (yes/no): ');
                        if (upgrade.toLowerCase() !== 'yes') {
                            email = '';
                            continue;
                        }
                    }
                    else {
                        const upgrade = await question('⚠️  This email exists as a regular user. Upgrade to admin? (yes/no): ');
                        if (upgrade.toLowerCase() !== 'yes') {
                            email = '';
                            continue;
                        }
                    }
                }
            }
        }
        const firstName = (await question('Enter first name (default: Admin): ')) || 'Admin';
        const lastName = (await question('Enter last name (default: User): ')) || 'User';
        let password = '';
        while (!password) {
            password = await question('Enter password (min 8 chars, 1 upper, 1 lower, 1 number, 1 special): ');
            if (!validatePassword(password)) {
                console.log('❌ Password does not meet requirements. Please try again.');
                console.log('   - At least 8 characters');
                console.log('   - At least 1 uppercase letter');
                console.log('   - At least 1 lowercase letter');
                console.log('   - At least 1 number');
                console.log('   - At least 1 special character (@$!%*?&)');
                password = '';
            }
        }
        const confirmPassword = await question('Confirm password: ');
        if (password !== confirmPassword) {
            console.log('❌ Passwords do not match. Aborting.');
            process.exit(1);
        }
        console.log('\n🔐 Hashing password...');
        const hashedPassword = await bcrypt.hash(password, 10);
        const existingUser = await userRepository.findOne({ where: { email } });
        if (existingUser) {
            existingUser.passwordHash = hashedPassword;
            existingUser.firstName = firstName;
            existingUser.lastName = lastName;
            existingUser.role = entities_1.UserRole.ADMIN;
            existingUser.isActive = true;
            existingUser.emailVerified = true;
            await userRepository.save(existingUser);
            console.log('\n✅ User upgraded to admin successfully!');
        }
        else {
            const adminUser = userRepository.create({
                email,
                passwordHash: hashedPassword,
                firstName,
                lastName,
                role: entities_1.UserRole.ADMIN,
                isActive: true,
                emailVerified: true,
                language: 'en',
                region: 'US',
                currency: 'USD',
            });
            await userRepository.save(adminUser);
            console.log('\n✅ Admin user created successfully!');
        }
        console.log('\n📋 Admin User Details:');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log(`📧 Email:      ${email}`);
        console.log(`👤 Name:       ${firstName} ${lastName}`);
        console.log(`🔑 Role:       ADMIN`);
        console.log(`💎 Tier:       ENTERPRISE`);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('\n🎉 You can now login with these credentials!\n');
    }
    catch (error) {
        console.error('\n❌ Error creating admin user:', error.message);
        process.exit(1);
    }
    finally {
        rl.close();
        await dataSource.destroy();
    }
}
createAdminUser();
//# sourceMappingURL=create-admin.js.map