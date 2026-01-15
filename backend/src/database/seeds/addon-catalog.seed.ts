import { DataSource } from 'typeorm';
import { AddonCatalog, AddonCatalogType } from '../entities/addon-catalog.entity';

export async function seedAddonCatalog(dataSource: DataSource): Promise<void> {
  const addonRepository = dataSource.getRepository(AddonCatalog);

  // Check if addons already exist
  const existingAddons = await addonRepository.count();
  if (existingAddons > 0) {
    console.log('Addon catalog already seeded. Skipping...');
    return;
  }

  const addons = [
    {
      slug: 'storage-10gb',
      name: 'Additional Storage - 10GB',
      description: 'Add 10GB of cloud storage for receipts, documents, and attachments',
      type: AddonCatalogType.STORAGE,
      price: 4.99,
      currency: 'USD',
      quantity: 10,
      unit: 'GB',
      isRecurring: true,
      billingCycle: 'monthly',
      validityDays: null,
      isActive: true,
      sortOrder: 1,
      metadata: {
        features: ['Cloud storage', 'Receipt uploads', 'Document attachments'],
      },
    },
    {
      slug: 'storage-50gb',
      name: 'Additional Storage - 50GB',
      description: 'Add 50GB of cloud storage - best value for heavy users',
      type: AddonCatalogType.STORAGE,
      price: 19.99,
      currency: 'USD',
      quantity: 50,
      unit: 'GB',
      isRecurring: true,
      billingCycle: 'monthly',
      validityDays: null,
      isActive: true,
      sortOrder: 2,
      metadata: {
        features: ['Cloud storage', 'Receipt uploads', 'Document attachments', 'Best value'],
        discount: '20% savings vs 10GB addon',
      },
    },
    {
      slug: 'transactions-1000',
      name: 'Additional Transactions - 1,000',
      description: 'Add 1,000 transactions to your monthly limit',
      type: AddonCatalogType.TRANSACTIONS,
      price: 9.99,
      currency: 'USD',
      quantity: 1000,
      unit: 'transactions',
      isRecurring: true,
      billingCycle: 'monthly',
      validityDays: null,
      isActive: true,
      sortOrder: 3,
      metadata: {
        features: ['Track more transactions', 'Full history access', 'Advanced analytics'],
      },
    },
    {
      slug: 'transactions-5000',
      name: 'Additional Transactions - 5,000',
      description: 'Add 5,000 transactions to your monthly limit - perfect for businesses',
      type: AddonCatalogType.TRANSACTIONS,
      price: 39.99,
      currency: 'USD',
      quantity: 5000,
      unit: 'transactions',
      isRecurring: true,
      billingCycle: 'monthly',
      validityDays: null,
      isActive: true,
      sortOrder: 4,
      metadata: {
        features: [
          'Track more transactions',
          'Full history access',
          'Advanced analytics',
          'Business ready',
        ],
        discount: '20% savings vs 1,000 addon',
      },
    },
    {
      slug: 'api-calls-10000',
      name: 'API Calls Package - 10,000/month',
      description: 'Add 10,000 API calls per month for integrations and automation',
      type: AddonCatalogType.API_CALLS,
      price: 19.99,
      currency: 'USD',
      quantity: 10000,
      unit: 'API calls',
      isRecurring: true,
      billingCycle: 'monthly',
      validityDays: null,
      isActive: true,
      sortOrder: 5,
      metadata: {
        features: ['REST API access', 'Webhook support', 'Rate limiting increased'],
      },
    },
    {
      slug: 'api-calls-50000',
      name: 'API Calls Package - 50,000/month',
      description: 'Add 50,000 API calls per month - for heavy integrations',
      type: AddonCatalogType.API_CALLS,
      price: 79.99,
      currency: 'USD',
      quantity: 50000,
      unit: 'API calls',
      isRecurring: true,
      billingCycle: 'monthly',
      validityDays: null,
      isActive: true,
      sortOrder: 6,
      metadata: {
        features: [
          'REST API access',
          'Webhook support',
          'Rate limiting increased',
          'Priority support',
        ],
        discount: '20% savings vs 10,000 addon',
      },
    },
    {
      slug: 'users-5',
      name: 'Additional Team Members - 5 Users',
      description: 'Add 5 more team members to your account',
      type: AddonCatalogType.USERS,
      price: 24.99,
      currency: 'USD',
      quantity: 5,
      unit: 'users',
      isRecurring: true,
      billingCycle: 'monthly',
      validityDays: null,
      isActive: true,
      sortOrder: 7,
      metadata: {
        features: [
          'Collaborative finance management',
          'Role-based permissions',
          'Activity tracking',
        ],
      },
    },
    {
      slug: 'users-10',
      name: 'Additional Team Members - 10 Users',
      description: 'Add 10 more team members - ideal for growing teams',
      type: AddonCatalogType.USERS,
      price: 44.99,
      currency: 'USD',
      quantity: 10,
      unit: 'users',
      isRecurring: true,
      billingCycle: 'monthly',
      validityDays: null,
      isActive: true,
      sortOrder: 8,
      metadata: {
        features: [
          'Collaborative finance management',
          'Role-based permissions',
          'Activity tracking',
          'Best value',
        ],
        discount: '10% savings vs 5-user addon',
      },
    },
    {
      slug: 'reports-unlimited',
      name: 'Unlimited Custom Reports',
      description: 'Generate unlimited custom financial reports with advanced templates',
      type: AddonCatalogType.REPORTS,
      price: 14.99,
      currency: 'USD',
      quantity: null,
      unit: 'unlimited',
      isRecurring: true,
      billingCycle: 'monthly',
      validityDays: null,
      isActive: true,
      sortOrder: 9,
      metadata: {
        features: [
          'Unlimited report generation',
          'Custom templates',
          'Scheduled reports',
          'Export all formats',
        ],
      },
    },
    {
      slug: 'priority-support',
      name: 'Priority Support',
      description: '24/7 priority customer support with dedicated account manager',
      type: AddonCatalogType.CUSTOM,
      price: 49.99,
      currency: 'USD',
      quantity: 1,
      unit: 'package',
      isRecurring: true,
      billingCycle: 'monthly',
      validityDays: null,
      isActive: true,
      sortOrder: 10,
      metadata: {
        features: [
          '24/7 priority support',
          'Dedicated account manager',
          'Video call support',
          '2-hour response time',
        ],
      },
    },
  ];

  console.log('Seeding addon catalog...');

  for (const addonData of addons) {
    const addon = addonRepository.create(addonData);
    await addonRepository.save(addon);
    console.log(`✓ Created ${addon.name} addon`);
  }

  console.log('✓ Addon catalog seeded successfully!');
}
