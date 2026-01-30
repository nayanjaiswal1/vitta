import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { DataSource } from 'typeorm';
import { User } from '../database/entities';
import {
  Subscription,
  SubscriptionTier,
  SubscriptionStatus,
} from '../database/entities/subscription.entity';

/**
 * Script to grant premium subscription to a specific user
 * Usage: ts-node src/scripts/grant-all-plans.ts 219388445+nayanjaiswal1@users.noreply.github.com
 */
async function grantPremiumSubscription() {
  const email = process.argv[2] || '219388445+nayanjaiswal1@users.noreply.github.com';

  console.log(`\n🚀 Granting premium subscription to ${email}...\n`);

  const app = await NestFactory.createApplicationContext(AppModule);
  const dataSource = app.get(DataSource);

  try {
    // Find user by email
    const userRepository = dataSource.getRepository(User);
    const user = await userRepository.findOne({ where: { email } });

    if (!user) {
      console.error(`❌ User with email ${email} not found`);
      await app.close();
      process.exit(1);
    }

    console.log(`✅ Found user: ${user.firstName} ${user.lastName} (${user.email})`);

    // Check if user already has a subscription
    const subscriptionRepository = dataSource.getRepository(Subscription);
    let subscription = await subscriptionRepository.findOne({
      where: { userId: user.id },
    });

    if (subscription) {
      console.log(
        `\n📝 Updating existing subscription from ${subscription.tier} to ${SubscriptionTier.PREMIUM}...`,
      );
      subscription.tier = SubscriptionTier.PREMIUM;
      subscription.status = SubscriptionStatus.ACTIVE;
      subscription.currentPeriodStart = new Date();
      subscription.currentPeriodEnd = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // 1 year from now
    } else {
      console.log(`\n📝 Creating new subscription with ${SubscriptionTier.PREMIUM}...`);
      subscription = subscriptionRepository.create({
        userId: user.id,
        tier: SubscriptionTier.PREMIUM,
        status: SubscriptionStatus.ACTIVE,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
      });
    }

    await subscriptionRepository.save(subscription);

    console.log(`\n✅ Successfully granted ${SubscriptionTier.PREMIUM} subscription to ${email}`);
    console.log(`\n📊 Subscription Details:`);
    console.log(`   - Tier: ${subscription.tier}`);
    console.log(`   - Status: ${subscription.status}`);
    console.log(`   - Period Start: ${subscription.currentPeriodStart.toISOString()}`);
    console.log(`   - Period End: ${subscription.currentPeriodEnd.toISOString()}`);

    console.log(`\n✨ Done! User ${email} now has access to all premium features.\n`);
  } catch (error) {
    console.error('\n❌ Error granting subscription:', error);
    throw error;
  } finally {
    await app.close();
  }
}

grantPremiumSubscription()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
