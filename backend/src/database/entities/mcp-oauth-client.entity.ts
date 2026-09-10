import { Column, Entity, Unique } from 'typeorm';
import { BaseEntity } from '../common/base.entity';

/**
 * A third-party MCP client (e.g. Claude Desktop, claude.ai) registered via RFC7591
 * Dynamic Client Registration. Public/PKCE-only: FMS never issues a client secret, so
 * there is nothing sensitive to store here beyond the registration itself.
 */
@Entity({ name: 'mcp_oauth_clients' })
@Unique(['clientId'])
export class McpOAuthClient extends BaseEntity {
  @Column({ type: 'varchar', length: 64, name: 'client_id' })
  clientId!: string;

  @Column({ type: 'varchar', length: 200, name: 'client_name' })
  clientName!: string;

  @Column({ type: 'text', array: true, name: 'redirect_uris' })
  redirectUris!: string[];

  @Column({ type: 'text', array: true, default: () => "'{}'::text[]" })
  scopes!: string[];
}
