import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  Unique,
} from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { encryptedTransformer } from '../common/transformers';
import { OAuthProvider } from './enums';
import { User } from './user.entity';

@Entity({ name: 'oauth_connections' })
@Unique(['userId', 'provider'])
@Index(['providerAccountId', 'provider'])
export class OAuthConnection extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'enum', enum: OAuthProvider, enumName: 'oauth_provider' })
  provider!: OAuthProvider;

  @Column({ type: 'citext' })
  email!: string;

  @Column({ type: 'varchar', length: 128, nullable: true, name: 'provider_account_id' })
  providerAccountId!: string | null;

  @Column({
    type: 'text',
    nullable: true,
    name: 'access_token_encrypted',
    transformer: encryptedTransformer,
  })
  accessToken!: string | null;

  @Column({
    type: 'text',
    nullable: true,
    name: 'refresh_token_encrypted',
    transformer: encryptedTransformer,
  })
  refreshToken!: string | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'token_expires_at' })
  tokenExpiresAt!: Date | null;

  @Column({ type: 'text', array: true, default: () => "'{}'::text[]", name: 'scopes' })
  scopes!: string[];

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive!: boolean;

  @Column({ type: 'timestamptz', nullable: true, name: 'last_synced_at' })
  lastSyncedAt!: Date | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;
}
