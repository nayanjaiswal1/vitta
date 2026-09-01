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
exports.seedAdminUser = seedAdminUser;
const bcrypt = __importStar(require("bcryptjs"));
const entities_1 = require("../entities");
async function seedAdminUser(dataSource) {
    console.log('Seeding admin user...');
    const userRepository = dataSource.getRepository(entities_1.User);
    const existingAdmin = await userRepository.findOne({
        where: { role: entities_1.UserRole.ADMIN },
    });
    if (existingAdmin) {
        console.log('✅ Admin user already exists:', existingAdmin.email);
        return existingAdmin;
    }
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@fms.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';
    const adminFirstName = process.env.ADMIN_FIRST_NAME || 'Admin';
    const adminLastName = process.env.ADMIN_LAST_NAME || 'User';
    const existingUser = await userRepository.findOne({
        where: { email: adminEmail },
    });
    if (existingUser) {
        existingUser.role = entities_1.UserRole.ADMIN;
        existingUser.isActive = true;
        existingUser.emailVerified = true;
        await userRepository.save(existingUser);
        console.log('✅ Upgraded existing user to admin:', existingUser.email);
        return existingUser;
    }
    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    const adminUser = userRepository.create({
        email: adminEmail,
        passwordHash: hashedPassword,
        firstName: adminFirstName,
        lastName: adminLastName,
        role: entities_1.UserRole.ADMIN,
        isActive: true,
        emailVerified: true,
        language: 'en',
        region: 'US',
        currency: 'USD',
    });
    await userRepository.save(adminUser);
    console.log('✅ Admin user created successfully!');
    console.log('📧 Email:', adminEmail);
    console.log('🔑 Password:', adminPassword);
    console.log('⚠️  IMPORTANT: Change the admin password after first login!');
    return adminUser;
}
//# sourceMappingURL=admin-user.seed.js.map