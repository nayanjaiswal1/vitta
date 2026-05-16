#!/usr/bin/env ts-node
import { resolve } from 'path';
import * as dotenv from 'dotenv';
dotenv.config({ path: resolve(__dirname, '../../.env') });

import { DataSource } from 'typeorm';
import { dataSourceOptions } from '../config/database.config';

async function updateAdminTiers() {
  console.log('\n🔄 Updating Admin User Subscription Tiers...\n');

  const dataSource = new DataSource(dataSourceOptions);

  try {
    console.log('📡 Connecting to database...');
    await dataSource.initialize();
    console.log('✅ Connected to database\n');

    // Update all admin users to ENTERPRISE tier
    const result = await dataSource.query(
      `UPDATE users
       SET "subscriptionTier" = 'enterprise'
       WHERE role = 'admin'
       AND "subscriptionTier" != 'enterprise'
       RETURNING email, role, "subscriptionTier"`,
    );

    if (result.length === 0) {
      console.log('✅ All admin users already have ENTERPRISE tier');
    } else {
      console.log(`✅ Updated ${result.length} admin user(s) to ENTERPRISE tier:\n`);
      result.forEach((user: any) => {
        const tier = (user as any).subscriptionTier /* TODO: join Subscription */ || 'enterprise';
        console.log(`   📧 ${user.email || 'Unknown'} → ${tier.toUpperCase()}`);
      });
    }

    console.log('\n🎉 Done!\n');
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  } finally {
    await dataSource.destroy();
  }
}

// Run the script
updateAdminTiers();
