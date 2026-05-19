import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { numericTransformer } from '../common/transformers';
import { User } from './user.entity';

@Entity({ name: 'usage_tracking' })
@Unique('uq_usage_tracking__user_id_period_year_period_month', [
  'userId',
  'periodYear',
  'periodMonth',
])
@Index(['periodYear', 'periodMonth'])
@Check(`"period_month" BETWEEN 1 AND 12`)
@Check(`"period_year" BETWEEN 2000 AND 2200`)
export class UsageTracking extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'smallint', name: 'period_year' })
  periodYear!: number;

  @Column({ type: 'smallint', name: 'period_month' })
  periodMonth!: number;

  @Column({ type: 'int', default: 0, name: 'transactions_count' })
  transactionsCount!: number;

  @Column({ type: 'int', default: 0, name: 'accounts_count' })
  accountsCount!: number;

  @Column({ type: 'int', default: 0, name: 'budgets_count' })
  budgetsCount!: number;

  @Column({ type: 'int', default: 0, name: 'groups_count' })
  groupsCount!: number;

  @Column({ type: 'int', default: 0, name: 'investments_count' })
  investmentsCount!: number;

  @Column({ type: 'int', default: 0, name: 'reports_count' })
  reportsCount!: number;

  @Column({ type: 'int', default: 0, name: 'api_calls_count' })
  apiCallsCount!: number;

  @Column({ type: 'int', default: 0, name: 'exports_count' })
  exportsCount!: number;

  @Column({ type: 'int', default: 0, name: 'imports_count' })
  importsCount!: number;

  @Column({
    type: 'bigint',
    default: 0,
    name: 'storage_used_bytes',
    transformer: numericTransformer,
  })
  storageUsedBytes!: number;

  @Column({ type: 'int', default: 0, name: 'ai_assistant_calls' })
  aiAssistantCalls!: number;

  @Column({ type: 'int', default: 0, name: 'advanced_analytics_views' })
  advancedAnalyticsViews!: number;

  @Column({ type: 'int', default: 0, name: 'insights_generated' })
  insightsGenerated!: number;

  @Column({ type: 'jsonb', nullable: true, name: 'last_updated_per_resource' })
  lastUpdatedPerResource!: Record<string, string> | null;
}
