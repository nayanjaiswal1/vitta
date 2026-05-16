import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { PhoneVerificationKind } from './enums';
import { User } from './user.entity';

@Entity({ name: 'phone_verifications' })
@Index(['phone', 'kind'])
@Index(['expiresAt'])
export class PhoneVerification extends BaseEntity {
  @Column({ type: 'varchar', length: 32 })
  phone!: string;

  @Column({ type: 'varchar', length: 80, name: 'code_hash' })
  codeHash!: string;

  @Column({
    type: 'enum',
    enum: PhoneVerificationKind,
    enumName: 'phone_verification_kind',
  })
  kind!: PhoneVerificationKind;

  @Column({ type: 'int', default: 0, name: 'attempts' })
  attempts!: number;

  @Column({ type: 'boolean', default: false })
  verified!: boolean;

  @Column({ type: 'timestamptz', name: 'expires_at' })
  expiresAt!: Date;

  @Column({ type: 'uuid', nullable: true, name: 'user_id' })
  userId!: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'user_id' })
  user!: User | null;
}
