import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  Unique,
} from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { ApiTokenScope } from './enums';
import { User } from './user.entity';

@Entity({ name: 'api_tokens' })
@Unique(['tokenHash'])
@Index(['userId', 'revokedAt'])
export class ApiToken extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: 200 })
  name!: string;

  @Column({ type: 'varchar', length: 16, name: 'token_prefix' })
  tokenPrefix!: string;

  @Column({ type: 'varchar', length: 64, name: 'token_hash' })
  tokenHash!: string;

  @Column({
    type: 'enum',
    enum: ApiTokenScope,
    array: true,
    enumName: 'api_token_scope',
    default: () => "'{read}'::api_token_scope[]",
  })
  scopes!: ApiTokenScope[];

  @Column({ type: 'timestamptz', nullable: true, name: 'expires_at' })
  expiresAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'revoked_at' })
  revokedAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'last_used_at' })
  lastUsedAt!: Date | null;

  @Column({ type: 'inet', nullable: true, name: 'last_used_ip' })
  lastUsedIp!: string | null;
}
