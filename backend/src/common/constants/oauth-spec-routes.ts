/**
 * Paths that speak the raw OAuth 2.1 / RFC7591 / RFC8414 / RFC9728 wire format to an
 * external client (Claude Desktop, claude.ai, any MCP client) rather than this app's
 * own `{success,data,message,timestamp}` envelope. A spec-compliant client parses the
 * response body directly against the RFC shape (e.g. the MCP SDK's
 * `OAuthMetadataSchema.parse(await response.json())`) — wrapping it breaks every field
 * lookup and the client fails discovery/registration/token silently.
 *
 * Checked in three places that must all agree: main.ts (global prefix exclude),
 * TransformInterceptor (skip success-envelope wrapping), AllExceptionsFilter (skip
 * error-envelope wrapping, use {error, error_description} instead). Does NOT include
 * /oauth/authorize (redirects, no JSON body) or /oauth/consent (called by our own
 * frontend, which expects the normal envelope).
 */
export const OAUTH_SPEC_PATHS = [
  '/.well-known/oauth-authorization-server',
  '/.well-known/oauth-protected-resource',
  '/.well-known/oauth-protected-resource/mcp',
  '/oauth/register',
  '/register',
  '/oauth/token',
  '/oauth/revoke',
] as const;

export function isOAuthSpecPath(path: string): boolean {
  const bare = path.split('?')[0];
  return (OAUTH_SPEC_PATHS as readonly string[]).includes(bare);
}
