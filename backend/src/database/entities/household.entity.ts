import { Check, Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { SoftDeletableEntity } from '../common/base.entity';
import { HouseholdMember } from './household-member.entity';
import { User } from './user.entity';

@Entity({ name: 'households' })
@Index(['ownerUserId'])
@Check(`"max_members" BETWEEN 1 AND 50`)
@Check(`"currency" = upper("currency") AND length("currency") = 3`)
export class Household extends SoftDeletableEntity {
  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'char', length: 3, default: 'USD' })
  currency!: string;

  @Column({ type: 'varchar', length: 50, default: 'UTC' })
  timezone!: string;

  @Column({ type: 'smallint', default: 10, name: 'max_members' })
  maxMembers!: number;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive!: boolean;

  @Column({ type: 'uuid', name: 'owner_user_id' })
  ownerUserId!: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'owner_user_id' })
  ownerUser!: User;

  @OneToMany(() => HouseholdMember, (m) => m.household)
  members!: HouseholdMember[];
}
