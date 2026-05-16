import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { SoftDeletableEntity } from '../common/base.entity';
import { HouseholdMemberStatus, HouseholdRole } from './enums';
import { Household } from './household.entity';
import { User } from './user.entity';

@Entity({ name: 'household_members' })
@Unique('uq_household_members__household_id_user_id', ['householdId', 'userId'])
@Index(['userId'])
@Index('ix_household_members__single_owner', ['householdId'], {
  unique: true,
  where: '"role" = \'owner\' AND "status" <> \'removed\'',
})
@Check(`("role" <> 'guest') OR ("guest_expires_at" IS NOT NULL)`)
export class HouseholdMember extends SoftDeletableEntity {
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

  @Column({ type: 'enum', enum: HouseholdRole, enumName: 'household_role' })
  role!: HouseholdRole;

  @Column({
    type: 'enum',
    enum: HouseholdMemberStatus,
    default: HouseholdMemberStatus.ACTIVE,
    enumName: 'household_member_status',
  })
  status!: HouseholdMemberStatus;

  @Column({ type: 'varchar', length: 60, nullable: true })
  nickname!: string | null;

  @Column({ type: 'text', array: true, default: () => "'{}'::text[]" })
  permissions!: string[];

  @Column({ type: 'timestamptz', name: 'joined_at' })
  joinedAt!: Date;

  @Column({ type: 'timestamptz', nullable: true, name: 'guest_expires_at' })
  guestExpiresAt!: Date | null;
}
