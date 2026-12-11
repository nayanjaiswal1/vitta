import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { hashedTokenTransformer } from '../common/transformers';
import { User } from './user.entity';

export interface SessionDeviceInfo {
  browser?: string;
  browserVersion?: string;
  os?: string;
  osVersion?: string;
  deviceType?: 'desktop' | 'mobile' | 'tablet' | 'unknown';
  manufacturer?: string;
  model?: string;
}

@Entity({ name: 'sessions' })
@Index(['userId', 'revokedAt'])
@Index(['refreshTokenHash'], { unique: true })
export class Session extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({
    type: 'varchar',
    length: 64,
    name: 'refresh_token_hash',
    transformer: hashedTokenTransformer,
  })
  refreshTokenHash!: string;

  @Column({ type: 'int', default: 1, name: 'token_version' })
  tokenVersion!: number;

  /** Last refresh-token rotation; bounds the grace window for the previous version. */
  @Column({ type: 'timestamptz', nullable: true, name: 'rotated_at' })
  rotatedAt!: Date | null;

  @Column({ type: 'jsonb', name: 'device_info' })
  deviceInfo!: SessionDeviceInfo;

  @Column({ type: 'inet', nullable: true, name: 'ip_address' })
  ipAddress!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  location!: string | null;

  @Column({ type: 'varchar', length: 1024, nullable: true, name: 'user_agent' })
  userAgent!: string | null;

  @Column({ type: 'timestamptz', name: 'last_active_at' })
  lastActiveAt!: Date;

  @Column({ type: 'timestamptz', name: 'expires_at' })
  expiresAt!: Date;

  @Column({ type: 'timestamptz', nullable: true, name: 'revoked_at' })
  revokedAt!: Date | null;

  @Column({ type: 'varchar', length: 64, nullable: true, name: 'revoked_reason' })
  revokedReason!: string | null;
}
