import { DataSource } from 'typeorm';
import { SubscriptionPlan } from '../entities/subscription-plan.entity';
import {
  SubscriptionTier,
  getTierLimits,
  getTierFeatures,
  TIER_LIMITS,
} from '../../common/config/subscription-config';

export async function seedSubscriptionPlans(dataSource: DataSource): Promise<void> {
  const planRepository = dataSource.getRepository(SubscriptionPlan);

  // Check if plans already exist
  const existingPlans = await planRepository.count();
  if (existingPlans > 0) {
    console.log('Subscription plans already seeded. Skipping...');
    return;
  }

  const plans = [
    {
      tier: SubscriptionTier.FREE,
      name: 'Free',
      description: 'Perfect for getting started with personal finance tracking',
      monthlyPrice: 0,
      yearlyPrice: 0,
      currency: 'USD',
      limits: getTierLimits(SubscriptionTier.FREE),
      features: getTierFeatures(SubscriptionTier.FREE),
      isActive: true,
      isPopular: false,
      sortOrder: 1,
    },
    {
      tier: SubscriptionTier.BASIC,
      name: 'Basic',
      description: 'Ideal for individuals serious about managing their finances',
      monthlyPrice: 9.99,
      yearlyPrice: 99.0,
      currency: 'USD',
      limits: getTierLimits(SubscriptionTier.BASIC),
      features: getTierFeatures(SubscriptionTier.BASIC),
      isActive: true,
      isPopular: true,
      sortOrder: 2,
    },
    {
      tier: SubscriptionTier.PREMIUM,
      name: 'Premium',
      description: 'Advanced features for power users and small businesses',
      monthlyPrice: 29.99,
      yearlyPrice: 299.0,
      currency: 'USD',
      limits: getTierLimits(SubscriptionTier.PREMIUM),
      features: getTierFeatures(SubscriptionTier.PREMIUM),
      isActive: true,
      isPopular: false,
      sortOrder: 3,
    },
    {
      tier: SubscriptionTier.ENTERPRISE,
      name: 'Enterprise',
      description: 'Complete solution for businesses and organizations',
      monthlyPrice: 99.99,
      yearlyPrice: 999.0,
      currency: 'USD',
      limits: getTierLimits(SubscriptionTier.ENTERPRISE),
      features: getTierFeatures(SubscriptionTier.ENTERPRISE),
      isActive: true,
      isPopular: false,
      sortOrder: 4,
    },
  ];

  console.log('Seeding subscription plans...');

  for (const planData of plans) {
    const plan = planRepository.create(planData);
    await planRepository.save(plan);
    console.log(`✓ Created ${plan.name} plan with ${plan.features.length} features`);
  }

  console.log('✓ Subscription plans seeded successfully!');
}
