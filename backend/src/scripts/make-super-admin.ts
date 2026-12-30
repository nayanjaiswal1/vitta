#!/usr/bin/env ts-node
import { resolve } from 'path';
import * as dotenv from 'dotenv';
dotenv.config({ path: resolve(__dirname, '../../.env') });

import { DataSource } from 'typeorm';
import { dataSourceOptions } from '../config/database.config';

const EMAIL = process.argv[2];
if (!EMAIL) {
  console.error('Usage: ts-node src/scripts/make-super-admin.ts <email>');
  process.exit(1);
}

async function makeSuperAdmin() {
  console.log('\n🔐 Making Super Admin...\n');

  const dataSource = new DataSource(dataSourceOptions);

  try {
    console.log('📡 Connecting to database...');
    await dataSource.initialize();
    console.log('✅ Connected to database\n');

    // Use raw query to avoid entity import issues
    const result = await dataSource.query(
      `UPDATE users SET
        role = 'admin',
        "subscriptionTier" = 'enterprise',
        "emailVerified" = true,
        "isActive" = true
      WHERE email = $1
      RETURNING *`,
      [EMAIL],
    );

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
    console.log(
      `💎 Tier:       ${((user as any).subscriptionTier /* TODO: join Subscription */ || 'enterprise').toUpperCase()}`,
    );
    console.log(`✉️  Verified:   ${user.emailVerified ? 'Yes' : 'No'}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n🎉 Done!\n');
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  } finally {
    await dataSource.destroy();
  }
}

// Run the script
makeSuperAdmin();
