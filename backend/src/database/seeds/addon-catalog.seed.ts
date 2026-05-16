import { DataSource } from 'typeorm';
import { AddonCatalog } from '../entities/addon-catalog.entity';
import { AddonType, ADDON_EFFECTS } from '../../common/config/subscription-config';
import { AddonKind } from '../entities';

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
      kind: AddonKind.EXTRA_STORAGE,
      price: 4.99,
      currency: 'USD',
      quantity: ADDON_EFFECTS[AddonType.EXTRA_STORAGE].bonuses.maxStorageGB || 10,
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
      kind: AddonKind.EXTRA_STORAGE,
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
      kind: AddonKind.EXTRA_TRANSACTIONS,
      price: 9.99,
      currency: 'USD',
      quantity: ADDON_EFFECTS[AddonType.EXTRA_TRANSACTIONS].bonuses.maxTransactionsPerMonth || 1000,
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
      kind: AddonKind.EXTRA_TRANSACTIONS,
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
      slug: 'api-calls-5000',
      name: 'API Calls Package - 5,000/month',
      description: 'Add 5,000 API calls per month for integrations and automation',
      kind: AddonKind.EXTRA_API_CALLS,
      price: 9.99,
      currency: 'USD',
      quantity: ADDON_EFFECTS[AddonType.EXTRA_API_CALLS].bonuses.maxApiCallsPerMonth || 5000,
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
      slug: 'api-calls-25000',
      name: 'API Calls Package - 25,000/month',
      description: 'Add 25,000 API calls per month - for heavy integrations',
      kind: AddonKind.EXTRA_API_CALLS,
      price: 39.99,
      currency: 'USD',
      quantity: 25000,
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
        discount: '20% savings vs 5,000 addon',
      },
    },
    {
      slug: 'users-5',
      name: 'Additional Team Members - 5 Users',
      description: 'Add 5 more team members to your account',
      kind: AddonKind.EXTRA_USERS,
      price: 24.99,
      currency: 'USD',
      quantity: ADDON_EFFECTS[AddonType.EXTRA_USERS].bonuses.maxUsers || 5,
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
      kind: AddonKind.EXTRA_USERS,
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
      slug: 'reports-extra',
      name: 'Extra Reports Package',
      description: 'Add 100 additional reports per month with advanced templates',
      kind: AddonKind.EXTRA_REPORTS,
      price: 14.99,
      currency: 'USD',
      quantity: ADDON_EFFECTS[AddonType.EXTRA_REPORTS].bonuses.maxReportsPerMonth || 100,
      unit: 'reports',
      isRecurring: true,
      billingCycle: 'monthly',
      validityDays: null,
      isActive: true,
      sortOrder: 9,
      metadata: {
        features: [
          'Additional monthly reports',
          'Custom templates',
          'Scheduled reports',
          'Export all formats',
        ],
      },
    },
    {
      slug: 'priority-support',
      name: 'Priority Support',
      description: '24/7 priority customer support with faster response times',
      kind: AddonKind.PRIORITY_SUPPORT,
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
          'Faster response times',
          'Video call support',
          '2-hour response time SLA',
        ],
      },
    },
  ];

  console.log('Seeding addon catalog...');

  for (const addonData of addons) {
    const addon = (await addonRepository.save(addonRepository.create(addonData as any))) as any;
    console.log(`✓ Created ${addon.name} addon (${addon.kind})`);
  }

  console.log('✓ Addon catalog seeded successfully!');
}
