import { DataSource } from 'typeorm';
import { SubscriptionPlan, SubscriptionTier } from '../entities/subscription-plan.entity';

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
      features: {
        maxTransactions: 100,
        maxAccounts: 2,
        maxCategories: 20,
        maxBudgets: 5,
        maxGoals: 3,
        maxInvestments: 0,
        storageGB: 0.5,
        apiCallsPerMonth: 0,
        exportFormats: ['csv'],
        advancedReports: false,
        customCategories: false,
        multiCurrency: false,
        budgetTracking: true,
        goalTracking: true,
        investmentTracking: false,
        aiInsights: false,
        prioritySupport: false,
        customBranding: false,
        apiAccess: false,
        webhooks: false,
        sso: false,
        auditLogs: false,
        teamMembers: 1,
      },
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
      features: {
        maxTransactions: 1000,
        maxAccounts: 10,
        maxCategories: 100,
        maxBudgets: 20,
        maxGoals: 10,
        maxInvestments: 5,
        storageGB: 5,
        apiCallsPerMonth: 1000,
        exportFormats: ['csv', 'excel', 'pdf'],
        advancedReports: true,
        customCategories: true,
        multiCurrency: true,
        budgetTracking: true,
        goalTracking: true,
        investmentTracking: true,
        aiInsights: true,
        prioritySupport: false,
        customBranding: false,
        apiAccess: false,
        webhooks: false,
        sso: false,
        auditLogs: false,
        teamMembers: 1,
      },
      isActive: true,
      isPopular: true,
      sortOrder: 2,
    },
    {
      tier: SubscriptionTier.PRO,
      name: 'Pro',
      description: 'Advanced features for power users and small businesses',
      monthlyPrice: 24.99,
      yearlyPrice: 249.0,
      currency: 'USD',
      features: {
        maxTransactions: -1, // Unlimited
        maxAccounts: 50,
        maxCategories: -1, // Unlimited
        maxBudgets: -1, // Unlimited
        maxGoals: -1, // Unlimited
        maxInvestments: -1, // Unlimited
        storageGB: 50,
        apiCallsPerMonth: 10000,
        exportFormats: ['csv', 'excel', 'pdf', 'json'],
        advancedReports: true,
        customCategories: true,
        multiCurrency: true,
        budgetTracking: true,
        goalTracking: true,
        investmentTracking: true,
        aiInsights: true,
        prioritySupport: true,
        customBranding: true,
        apiAccess: true,
        webhooks: true,
        sso: false,
        auditLogs: true,
        teamMembers: 5,
      },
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
      features: {
        maxTransactions: -1, // Unlimited
        maxAccounts: -1, // Unlimited
        maxCategories: -1, // Unlimited
        maxBudgets: -1, // Unlimited
        maxGoals: -1, // Unlimited
        maxInvestments: -1, // Unlimited
        storageGB: -1, // Unlimited
        apiCallsPerMonth: -1, // Unlimited
        exportFormats: ['csv', 'excel', 'pdf', 'json'],
        advancedReports: true,
        customCategories: true,
        multiCurrency: true,
        budgetTracking: true,
        goalTracking: true,
        investmentTracking: true,
        aiInsights: true,
        prioritySupport: true,
        customBranding: true,
        apiAccess: true,
        webhooks: true,
        sso: true,
        auditLogs: true,
        teamMembers: -1, // Unlimited
      },
      isActive: true,
      isPopular: false,
      sortOrder: 4,
    },
  ];

  console.log('Seeding subscription plans...');

  for (const planData of plans) {
    const plan = planRepository.create(planData);
    await planRepository.save(plan);
    console.log(`✓ Created ${plan.name} plan`);
  }

  console.log('✓ Subscription plans seeded successfully!');
}
