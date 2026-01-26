import { MigrationInterface, QueryRunner } from 'typeorm';
import { SubscriptionTier } from '@common/config/subscription-config';

export class PopulateFeatureFlags1737900000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create feature_flags table
    await queryRunner.query(`
      CREATE TABLE "feature_flags" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "key" varchar NOT NULL UNIQUE,
        "name" varchar NOT NULL,
        "description" text,
        "category" varchar,
        "isActive" boolean NOT NULL DEFAULT true,
        "isSystem" boolean NOT NULL DEFAULT false,
        "metadata" jsonb,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_feature_flags_key" ON "feature_flags" ("key")
    `);

    // Create tier_feature_access table
    await queryRunner.query(`
      CREATE TABLE "tier_feature_access" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "featureFlagId" uuid NOT NULL,
        "tier" varchar NOT NULL,
        "isEnabled" boolean NOT NULL DEFAULT true,
        "restrictions" jsonb,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now(),
        CONSTRAINT "FK_tier_feature_access_feature_flag" FOREIGN KEY ("featureFlagId")
          REFERENCES "feature_flags"("id") ON DELETE CASCADE,
        CONSTRAINT "UQ_tier_feature_access" UNIQUE ("featureFlagId", "tier")
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_tier_feature_access_tier" ON "tier_feature_access" ("tier")
    `);

    // Create user_feature_overrides table
    await queryRunner.query(`
      CREATE TABLE "user_feature_overrides" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "featureFlagId" uuid NOT NULL,
        "isEnabled" boolean NOT NULL,
        "reason" varchar,
        "grantedBy" uuid,
        "expiresAt" timestamp,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now(),
        CONSTRAINT "FK_user_feature_overrides_user" FOREIGN KEY ("userId")
          REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_user_feature_overrides_feature_flag" FOREIGN KEY ("featureFlagId")
          REFERENCES "feature_flags"("id") ON DELETE CASCADE,
        CONSTRAINT "UQ_user_feature_overrides" UNIQUE ("userId", "featureFlagId")
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_user_feature_overrides_user" ON "user_feature_overrides" ("userId")
    `);

    // Define all feature flags with their metadata
    const features = [
      // Core Financial Features
      { key: 'BASIC_TRANSACTIONS', name: 'Basic Transactions', category: 'Core Financial', tiers: ['FREE', 'BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'UNLIMITED_TRANSACTIONS', name: 'Unlimited Transactions', category: 'Core Financial', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'RECURRING_TRANSACTIONS', name: 'Recurring Transactions', category: 'Core Financial', tiers: ['BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'TRANSACTION_ATTACHMENTS', name: 'Transaction Attachments', category: 'Core Financial', tiers: ['BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'TRANSACTION_TAGS', name: 'Transaction Tags', category: 'Core Financial', tiers: ['BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'BULK_OPERATIONS', name: 'Bulk Operations', category: 'Core Financial', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'ADVANCED_SEARCH', name: 'Advanced Search', category: 'Core Financial', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'TRANSACTION_SPLITS', name: 'Transaction Splits', category: 'Core Financial', tiers: ['PREMIUM', 'ENTERPRISE'] },

      // Account Management
      { key: 'MULTIPLE_ACCOUNTS', name: 'Multiple Accounts', category: 'Account Management', tiers: ['FREE', 'BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'UNLIMITED_ACCOUNTS', name: 'Unlimited Accounts', category: 'Account Management', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'ACCOUNT_RECONCILIATION', name: 'Account Reconciliation', category: 'Account Management', tiers: ['BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'MULTI_CURRENCY', name: 'Multi Currency', category: 'Account Management', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'INVESTMENT_TRACKING', name: 'Investment Tracking', category: 'Account Management', tiers: ['BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'PORTFOLIO_ANALYTICS', name: 'Portfolio Analytics', category: 'Account Management', tiers: ['PREMIUM', 'ENTERPRISE'] },

      // Budget & Planning
      { key: 'BASIC_BUDGETS', name: 'Basic Budgets', category: 'Budget & Planning', tiers: ['FREE', 'BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'UNLIMITED_BUDGETS', name: 'Unlimited Budgets', category: 'Budget & Planning', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'BUDGET_TEMPLATES', name: 'Budget Templates', category: 'Budget & Planning', tiers: ['BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'BUDGET_ROLLOVER', name: 'Budget Rollover', category: 'Budget & Planning', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'EXPENSE_FORECASTING', name: 'Expense Forecasting', category: 'Budget & Planning', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'SAVINGS_GOALS', name: 'Savings Goals', category: 'Budget & Planning', tiers: ['BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'FINANCIAL_GOALS', name: 'Financial Goals', category: 'Budget & Planning', tiers: ['PREMIUM', 'ENTERPRISE'] },

      // Categories & Organization
      { key: 'CUSTOM_CATEGORIES', name: 'Custom Categories', category: 'Categories & Organization', tiers: ['FREE', 'BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'UNLIMITED_CATEGORIES', name: 'Unlimited Categories', category: 'Categories & Organization', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'CATEGORY_GROUPS', name: 'Category Groups', category: 'Categories & Organization', tiers: ['BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'CATEGORY_RULES', name: 'Category Rules', category: 'Categories & Organization', tiers: ['PREMIUM', 'ENTERPRISE'] },

      // Reporting & Analytics
      { key: 'BASIC_REPORTS', name: 'Basic Reports', category: 'Reporting & Analytics', tiers: ['FREE', 'BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'ADVANCED_REPORTS', name: 'Advanced Reports', category: 'Reporting & Analytics', tiers: ['BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'CUSTOM_REPORTS', name: 'Custom Reports', category: 'Reporting & Analytics', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'EXPORT_DATA', name: 'Export Data', category: 'Reporting & Analytics', tiers: ['FREE', 'BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'EXPORT_FORMATS', name: 'Export Formats', category: 'Reporting & Analytics', tiers: ['BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'SCHEDULED_REPORTS', name: 'Scheduled Reports', category: 'Reporting & Analytics', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'REPORT_SHARING', name: 'Report Sharing', category: 'Reporting & Analytics', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'DASHBOARD', name: 'Dashboard', category: 'Reporting & Analytics', tiers: ['FREE', 'BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'ANALYTICS_DASHBOARD', name: 'Analytics Dashboard', category: 'Reporting & Analytics', tiers: ['BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'INSIGHTS_AI', name: 'AI Insights', category: 'Reporting & Analytics', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'PREDICTIVE_ANALYTICS', name: 'Predictive Analytics', category: 'Reporting & Analytics', tiers: ['ENTERPRISE'] },
      { key: 'ADVANCED_ANALYTICS', name: 'Advanced Analytics', category: 'Reporting & Analytics', tiers: ['PREMIUM', 'ENTERPRISE'] },

      // Automation & AI
      { key: 'AUTO_CATEGORIZATION', name: 'Auto Categorization', category: 'Automation & AI', tiers: ['BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'SMART_RULES', name: 'Smart Rules', category: 'Automation & AI', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'AI_INSIGHTS', name: 'AI Insights', category: 'Automation & AI', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'AI_RECOMMENDATIONS', name: 'AI Recommendations', category: 'Automation & AI', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'ANOMALY_DETECTION', name: 'Anomaly Detection', category: 'Automation & AI', tiers: ['ENTERPRISE'] },
      { key: 'AI_ASSISTANT', name: 'AI Assistant', category: 'Automation & AI', tiers: ['PREMIUM', 'ENTERPRISE'] },

      // Collaboration & Sharing
      { key: 'MULTI_USER', name: 'Multi User', category: 'Collaboration & Sharing', tiers: ['BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'UNLIMITED_USERS', name: 'Unlimited Users', category: 'Collaboration & Sharing', tiers: ['ENTERPRISE'] },
      { key: 'ROLE_BASED_ACCESS', name: 'Role Based Access', category: 'Collaboration & Sharing', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'AUDIT_LOGS', name: 'Audit Logs', category: 'Collaboration & Sharing', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'ACTIVITY_TRACKING', name: 'Activity Tracking', category: 'Collaboration & Sharing', tiers: ['BASIC', 'PREMIUM', 'ENTERPRISE'] },

      // Import & Export
      { key: 'BANK_IMPORT', name: 'Bank Import', category: 'Import & Export', tiers: ['BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'AUTO_IMPORT', name: 'Auto Import', category: 'Import & Export', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'BULK_IMPORT', name: 'Bulk Import', category: 'Import & Export', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'API_ACCESS', name: 'API Access', category: 'Import & Export', tiers: ['BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'WEBHOOK_INTEGRATION', name: 'Webhook Integration', category: 'Import & Export', tiers: ['PREMIUM', 'ENTERPRISE'] },

      // Security & Compliance
      { key: 'TWO_FACTOR_AUTH', name: 'Two Factor Auth', category: 'Security & Compliance', tiers: ['FREE', 'BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'ADVANCED_ENCRYPTION', name: 'Advanced Encryption', category: 'Security & Compliance', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'COMPLIANCE_REPORTS', name: 'Compliance Reports', category: 'Security & Compliance', tiers: ['ENTERPRISE'] },
      { key: 'DATA_RETENTION_POLICIES', name: 'Data Retention Policies', category: 'Security & Compliance', tiers: ['ENTERPRISE'] },

      // Support & Service
      { key: 'EMAIL_SUPPORT', name: 'Email Support', category: 'Support & Service', tiers: ['FREE', 'BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'PRIORITY_SUPPORT', name: 'Priority Support', category: 'Support & Service', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'PHONE_SUPPORT', name: 'Phone Support', category: 'Support & Service', tiers: ['ENTERPRISE'] },
      { key: 'DEDICATED_ACCOUNT_MANAGER', name: 'Dedicated Account Manager', category: 'Support & Service', tiers: ['ENTERPRISE'] },
      { key: 'SLA_GUARANTEE', name: 'SLA Guarantee', category: 'Support & Service', tiers: ['ENTERPRISE'] },

      // Storage & Data
      { key: 'EXTENDED_STORAGE', name: 'Extended Storage', category: 'Storage & Data', tiers: ['BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'UNLIMITED_STORAGE', name: 'Unlimited Storage', category: 'Storage & Data', tiers: ['ENTERPRISE'] },
      { key: 'DOCUMENT_STORAGE', name: 'Document Storage', category: 'Storage & Data', tiers: ['BASIC', 'PREMIUM', 'ENTERPRISE'] },

      // Advanced Features
      { key: 'WHITE_LABEL', name: 'White Label', category: 'Advanced Features', tiers: ['ENTERPRISE'] },
      { key: 'CUSTOM_BRANDING', name: 'Custom Branding', category: 'Advanced Features', tiers: ['ENTERPRISE'] },
      { key: 'API_RATE_LIMITS', name: 'API Rate Limits', category: 'Advanced Features', tiers: ['BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'CUSTOM_INTEGRATIONS', name: 'Custom Integrations', category: 'Advanced Features', tiers: ['ENTERPRISE'] },
      { key: 'ADMIN_PANEL', name: 'Admin Panel', category: 'Advanced Features', tiers: ['ENTERPRISE'] },
      { key: 'GROUPS', name: 'Groups', category: 'Advanced Features', tiers: ['PREMIUM', 'ENTERPRISE'] },
      { key: 'LEND_BORROW', name: 'Lend Borrow', category: 'Advanced Features', tiers: ['BASIC', 'PREMIUM', 'ENTERPRISE'] },
      { key: 'INVESTMENTS', name: 'Investments', category: 'Advanced Features', tiers: ['PREMIUM', 'ENTERPRISE'] },
    ];

    // Insert feature flags and their tier access
    for (const feature of features) {
      // Insert feature flag
      const result = await queryRunner.query(
        `INSERT INTO "feature_flags" ("key", "name", "category", "isSystem", "description")
         VALUES ($1, $2, $3, true, $4)
         RETURNING id`,
        [
          feature.key,
          feature.name,
          feature.category,
          `${feature.name} - Available in ${feature.tiers.join(', ')} tiers`,
        ],
      );

      const featureFlagId = result[0].id;

      // Insert tier access records
      for (const tier of feature.tiers) {
        await queryRunner.query(
          `INSERT INTO "tier_feature_access" ("featureFlagId", "tier")
           VALUES ($1, $2)`,
          [featureFlagId, tier],
        );
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "user_feature_overrides"`);
    await queryRunner.query(`DROP TABLE "tier_feature_access"`);
    await queryRunner.query(`DROP TABLE "feature_flags"`);
  }
}
