import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { PrivacyRuleKind } from './enums';
import { Household } from './household.entity';
import { User } from './user.entity';

@Entity({ name: 'transaction_privacy_rules' })
@Index(['householdId', 'userId', 'isActive'])
@Index('ix_transaction_privacy_rules__hidden_from_gin', { synchronize: false })
export class TransactionPrivacyRule extends BaseEntity {
  @Column({ type: 'uuid', name: 'household_id' })
  householdId!: string;

  @ManyToOne(() => Household, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'household_id' })
  household!: Household;

  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'enum', enum: PrivacyRuleKind, enumName: 'privacy_rule_kind' })
  kind!: PrivacyRuleKind;

  @Column({ type: 'jsonb', default: () => "'{}'::jsonb" })
  condition!: Record<string, unknown>;

  @Column({ type: 'uuid', array: true, default: () => "'{}'::uuid[]", name: 'hidden_from' })
  hiddenFrom!: string[];

  @Column({ type: 'int', default: 0 })
  priority!: number;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive!: boolean;
}
