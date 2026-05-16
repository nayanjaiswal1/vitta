import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  Unique,
} from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { Account } from './account.entity';
import { Household } from './household.entity';

@Entity({ name: 'household_account_shares' })
@Unique('uq_household_account_shares__household_id_account_id', ['householdId', 'accountId'])
@Index('ix_household_account_shares__visible_to_gin', { synchronize: false })
@Index('ix_household_account_shares__hidden_from_gin', { synchronize: false })
export class HouseholdAccountShare extends BaseEntity {
  @Column({ type: 'uuid', name: 'household_id' })
  householdId!: string;

  @ManyToOne(() => Household, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'household_id' })
  household!: Household;

  @Column({ type: 'uuid', name: 'account_id' })
  accountId!: string;

  @ManyToOne(() => Account, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'account_id' })
  account!: Account;

  @Column({ type: 'boolean', default: false, name: 'is_shared' })
  isShared!: boolean;

  @Column({ type: 'uuid', array: true, default: () => "'{}'::uuid[]", name: 'visible_to' })
  visibleTo!: string[];

  @Column({ type: 'uuid', array: true, default: () => "'{}'::uuid[]", name: 'hidden_from' })
  hiddenFrom!: string[];
}
