#!/usr/bin/env ts-node
import { resolve } from 'path';
import * as dotenv from 'dotenv';
dotenv.config({ path: resolve(__dirname, '../../.env') });

import { DataSource } from 'typeorm';
import { User, UserRole } from '../database/entities';
import { dataSourceOptions } from '../config/database.config';

async function promoteToAdmin() {
  const email = process.argv[2];
  if (!email) {
    console.error('Usage: ts-node promote-to-admin.ts <email>');
    process.exit(1);
  }

  const dataSource = new DataSource(dataSourceOptions);

  try {
    await dataSource.initialize();
    const userRepository = dataSource.getRepository(User);

    const user = await userRepository.findOne({ where: { email } });
    if (!user) {
      console.error(`No user found with email: ${email}`);
      process.exit(1);
    }

    user.role = UserRole.ADMIN;
    user.isActive = true;
    user.emailVerified = true;
    await userRepository.save(user);

    console.log(`✅ ${email} is now an admin (role=${user.role}).`);
  } finally {
    await dataSource.destroy();
  }
}

promoteToAdmin();
