import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { User } from './user.entity';

@Entity({ name: 'two_factor_backup_codes' })
@Index(['userId', 'consumedAt'])
export class TwoFactorBackupCode extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: 80, name: 'code_hash' })
  codeHash!: string;

  @Column({ type: 'timestamptz', nullable: true, name: 'consumed_at' })
  consumedAt!: Date | null;
}
