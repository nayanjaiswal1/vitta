import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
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
    default: '{read}',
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

  /** Set only on tokens issued by the MCP OAuth flow; null for tokens made by hand in Settings. */
  @Column({ type: 'varchar', length: 64, nullable: true, name: 'oauth_client_id' })
  oauthClientId!: string | null;

  /** One consent = one grant. Rotation and revocation act on every token of the grant. */
  @Index('IDX_api_tokens_oauth_grant_id')
  @Column({ type: 'uuid', nullable: true, name: 'oauth_grant_id' })
  oauthGrantId!: string | null;

  /** 'access' authenticates MCP calls; 'refresh' is only accepted by /oauth/token. */
  @Column({ type: 'varchar', length: 10, nullable: true, name: 'oauth_kind' })
  oauthKind!: OAuthTokenKind | null;
}

export type OAuthTokenKind = 'access' | 'refresh';
