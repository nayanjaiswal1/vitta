import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { User } from './user.entity';

/**
 * A single-use OAuth 2.1 + PKCE authorization code, alive for 10 minutes between
 * `/oauth/authorize` consent and the `/oauth/token` exchange.
 */
@Entity({ name: 'mcp_auth_codes' })
@Unique(['codeHash'])
@Index(['expiresAt'])
export class McpAuthCode extends BaseEntity {
  @Column({ type: 'varchar', length: 64, name: 'code_hash' })
  codeHash!: string;

  @Column({ type: 'varchar', length: 64, name: 'client_id' })
  clientId!: string;

  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'text', name: 'redirect_uri' })
  redirectUri!: string;

  @Column({ type: 'varchar', length: 128, name: 'code_challenge' })
  codeChallenge!: string;

  @Column({ type: 'text', array: true, default: () => "'{}'::text[]" })
  scopes!: string[];

  @Column({ type: 'timestamptz', name: 'expires_at' })
  expiresAt!: Date;

  @Column({ type: 'timestamptz', nullable: true, name: 'used_at' })
  usedAt!: Date | null;
}
