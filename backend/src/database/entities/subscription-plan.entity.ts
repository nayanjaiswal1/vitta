import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum SubscriptionTier {
  FREE = 'free',
  BASIC = 'basic',
  PRO = 'pro',
  ENTERPRISE = 'enterprise',
}

export enum BillingCycle {
  MONTHLY = 'monthly',
  YEARLY = 'yearly',
}

@Entity('subscription_plans')
export class SubscriptionPlan {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  tier: SubscriptionTier;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  monthlyPrice: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  yearlyPrice: number;

  @Column({ default: 'USD' })
  currency: string;

  @Column({ type: 'jsonb', nullable: true })
  features: {
    maxTransactions?: number;
    maxAccounts?: number;
    maxCategories?: number;
    maxBudgets?: number;
    maxGoals?: number;
    maxInvestments?: number;
    storageGB?: number;
    apiCallsPerMonth?: number;
    exportFormats?: string[];
    advancedReports?: boolean;
    customCategories?: boolean;
    multiCurrency?: boolean;
    budgetTracking?: boolean;
    goalTracking?: boolean;
    investmentTracking?: boolean;
    aiInsights?: boolean;
    prioritySupport?: boolean;
    customBranding?: boolean;
    apiAccess?: boolean;
    webhooks?: boolean;
    sso?: boolean;
    auditLogs?: boolean;
    teamMembers?: number;
  };

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: false })
  isPopular: boolean;

  @Column({ type: 'int', default: 0 })
  sortOrder: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
