import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum AddonCatalogType {
  STORAGE = 'storage',
  TRANSACTIONS = 'transactions',
  API_CALLS = 'api_calls',
  USERS = 'users',
  REPORTS = 'reports',
  CUSTOM = 'custom',
}

@Entity('addon_catalog')
export class AddonCatalog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  slug: string; // e.g., 'storage-10gb', 'transactions-1000'

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column()
  type: AddonCatalogType;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @Column({ default: 'USD' })
  currency: string;

  @Column({ type: 'int', nullable: true })
  quantity: number; // e.g., 10 for 10GB, 1000 for 1000 transactions

  @Column({ nullable: true })
  unit: string; // e.g., 'GB', 'transactions', 'users'

  @Column({ default: true })
  isRecurring: boolean;

  @Column({ nullable: true })
  billingCycle: string; // 'monthly', 'yearly'

  @Column({ type: 'int', nullable: true })
  validityDays: number; // null = follows billing cycle

  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'int', default: 0 })
  sortOrder: number;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
