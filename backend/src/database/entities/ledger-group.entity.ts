import { Check, Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { SoftDeletableEntity } from '../common/base.entity';
import { LedgerGroupType } from './enums';
import { Household } from './household.entity';
import { LedgerEntry } from './ledger-entry.entity';
import { LedgerGroupMember } from './ledger-group-member.entity';
import { User } from './user.entity';

@Entity({ name: 'ledger_groups' })
@Index(['ownerUserId', 'type'])
@Index(['type', 'isActive'])
@Index('uq_ledger_groups__splitwise_id', ['splitwiseId'], {
  unique: true,
  where: '"splitwise_id" IS NOT NULL',
})
@Check(`"currency" = upper("currency") AND length("currency") = 3`)
@Check(
  `("type" = 'one_to_one' AND "participant_count" = 2) OR ("type" <> 'one_to_one' AND "participant_count" >= 2)`,
)
export class LedgerGroup extends SoftDeletableEntity {
  @Column({ type: 'varchar', length: 200 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'enum', enum: LedgerGroupType, enumName: 'ledger_group_type' })
  type!: LedgerGroupType;

  @Column({ type: 'char', length: 3, default: 'USD' })
  currency!: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  icon!: string | null;

  @Column({ type: 'varchar', length: 16, nullable: true })
  color!: string | null;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive!: boolean;

  @Column({ type: 'smallint', default: 2, name: 'participant_count' })
  participantCount!: number;

  @Column({ type: 'uuid', name: 'owner_user_id' })
  ownerUserId!: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'owner_user_id' })
  ownerUser!: User;

  @Column({ type: 'uuid', nullable: true, name: 'household_id' })
  householdId!: string | null;

  @ManyToOne(() => Household, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'household_id' })
  household!: Household | null;

  /** Splitwise group id when this group is pulled from Splitwise (Phase 1: read-only, pull-only sync). */
  @Column({ type: 'bigint', nullable: true, name: 'splitwise_id' })
  splitwiseId!: string | null;

  @OneToMany(() => LedgerGroupMember, (m) => m.group)
  members!: LedgerGroupMember[];

  @OneToMany(() => LedgerEntry, (e) => e.group)
  entries!: LedgerEntry[];
}
