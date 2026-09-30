import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { SoftDeletableEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { LedgerMemberRole } from './enums';
import { LedgerGroup } from './ledger-group.entity';
import { User } from './user.entity';

@Entity({ name: 'ledger_group_members' })
@Index('uq_ledger_group_members__group_id_user_id', ['groupId', 'userId'], {
  unique: true,
  where: '"user_id" IS NOT NULL',
})
@Index('uq_ledger_group_members__group_id_splitwise_id', ['groupId', 'splitwiseId'], {
  unique: true,
  where: '"splitwise_id" IS NOT NULL',
})
@Index(['groupId', 'role'])
export class LedgerGroupMember extends SoftDeletableEntity {
  @Column({ type: 'uuid', name: 'group_id' })
  groupId!: string;

  @ManyToOne(() => LedgerGroup, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'group_id' })
  group!: LedgerGroup;

  @Column({ type: 'uuid', nullable: true, name: 'user_id' })
  userId!: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'user_id' })
  user!: User | null;

  @Column({ type: 'varchar', length: 120, nullable: true, name: 'display_name' })
  displayName!: string | null;

  @Column({ type: 'citext', nullable: true, name: 'external_email' })
  externalEmail!: string | null;

  @Column({ type: 'varchar', length: 32, nullable: true, name: 'external_phone' })
  externalPhone!: string | null;

  @Column({
    type: 'enum',
    enum: LedgerMemberRole,
    default: LedgerMemberRole.MEMBER,
    enumName: 'ledger_member_role',
  })
  role!: LedgerMemberRole;

  @MoneyColumn({ default: 0, comment: 'Cached net balance; positive = owed to this member' })
  balance!: number;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive!: boolean;

  @Column({ type: 'timestamptz', nullable: true, name: 'left_at' })
  leftAt!: Date | null;

  /** Splitwise user id for this member, when pulled from a Splitwise group/friend sync. Unique per group. */
  @Column({ type: 'bigint', nullable: true, name: 'splitwise_id' })
  splitwiseId!: string | null;

  /** Best available human label: explicit displayName, then the linked user's name, then contact info. */
  get displayLabel(): string {
    if (this.displayName) {
      return this.displayName;
    }
    if (this.user) {
      return `${this.user.firstName} ${this.user.lastName}`.trim();
    }
    return this.externalEmail || this.externalPhone || this.userId || this.id;
  }
}
