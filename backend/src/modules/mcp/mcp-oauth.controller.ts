import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import * as crypto from 'crypto';
import { McpOAuthClient, McpAuthCode } from '@database/entities';
import { ApiTokensService, OAuthTokenPair } from '@modules/api-tokens/api-tokens.service';
import { Public } from '@common/decorators/public.decorator';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { Throttle } from '@nestjs/throttler';
import { buildAgentSetupDoc } from './agent-setup';

const AUTH_CODE_TTL_MS = 2 * 60 * 1000;
/** Scopes an OAuth client can ever get. Admin stays a manual grant via Settings > API Tokens. */
const OAUTH_SCOPES = ['read', 'write'];
const DEFAULT_SCOPES = ['read', 'write'];
/** RFC 7636 §4.2: S256 challenge is BASE64URL(SHA256(verifier)), 43 chars; allow the spec range. */
const PKCE_CHALLENGE = /^[A-Za-z0-9_-]{43,128}$/;
const PKCE_VERIFIER = /^[A-Za-z0-9._~-]{43,128}$/;
const MAX_CLIENT_NAME = 100;
const MAX_REDIRECT_URIS = 10;
const MAX_REDIRECT_URI_LENGTH = 2048;

function randomOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}
function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}
function sha256Base64Url(value: string): string {
  return crypto.createHash('sha256').update(value).digest('base64url');
}
function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

/** RFC 6749 §5.2 error: the exception filter turns `oauthError` into the `error` field. */
function oauthError(code: string, description: string, status = HttpStatus.BAD_REQUEST) {
  return new HttpException({ oauthError: code, message: description }, status);
}

function tokenResponse(pair: OAuthTokenPair) {
  return {
    access_token: pair.accessToken,
    token_type: 'Bearer',
    expires_in: pair.expiresIn,
    refresh_token: pair.refreshToken,
    scope: pair.scopes.join(' '),
  };
}

interface ConsentRequestBody {
  client_id?: string;
  redirect_uri?: string;
  code_challenge?: string;
  scope?: string;
  state?: string;
  granted_scopes?: string[];
  confirm_new_scopes?: boolean;
}

/**
 * OAuth 2.1 + PKCE + RFC 7591 Dynamic Client Registration + RFC 7009 revocation, scoped to letting
 * an MCP client (Claude Desktop, claude.ai, Claude Code, Codex, Cursor) connect to the JSON-RPC
 * transport at POST /mcp (mcp-jsonrpc.controller.ts). Public clients only: Vitta never issues a
 * client secret; every authorization_code grant must present a PKCE S256 verifier instead.
 *
 * One consent = one grant (`api_tokens.oauth_grant_id`, the auth code's id). Access and refresh
 * tokens are rows in api_tokens tagged with that grant, so a connection shows up and is revoked
 * from Settings > API Tokens. Refresh tokens are single-use; presenting a rotated-out one, or
 * replaying a used auth code, ends the whole grant.
 */
@Controller()
export class McpOAuthController {
  constructor(
    @InjectRepository(McpOAuthClient) private readonly clientRepo: Repository<McpOAuthClient>,
    @InjectRepository(McpAuthCode) private readonly codeRepo: Repository<McpAuthCode>,
    private readonly apiTokensService: ApiTokensService,
    private readonly configService: ConfigService,
  ) {}

  /** Issuer and every advertised URL come from config so a spoofed Host header can't change them. */
  private issuer(req: Request): string {
    return (
      this.configService.get<string>('app.backendUrl') || `${req.protocol}://${req.get('host')}`
    );
  }

  /** RFC 8707: the one resource this server protects. */
  private canonicalResource(req: Request): string {
    return `${this.issuer(req)}/mcp`;
  }

  private assertValidResource(resource: string | undefined, req: Request): void {
    if (resource && resource !== this.canonicalResource(req)) {
      throw oauthError('invalid_target', `resource must be ${this.canonicalResource(req)}`);
    }
  }

  /**
   * Client + redirect + scope checks shared by authorize, consent details, approve and deny, so
   * none of them can be reached with a redirect the client never registered.
   */
  private async resolveRequest(
    clientId: string | undefined,
    redirectUri: string | undefined,
    scopeParam: string | undefined,
  ): Promise<{ client: McpOAuthClient; scopes: string[] }> {
    const client = clientId ? await this.clientRepo.findOne({ where: { clientId } }) : null;
    if (!client || !redirectUri || !client.redirectUris.includes(redirectUri)) {
      throw oauthError('invalid_request', 'Unknown client or unregistered redirect_uri');
    }
    const requested = (scopeParam || '').split(' ').filter(Boolean);
    const allowed = client.scopes.filter((s) => OAUTH_SCOPES.includes(s));
    const unknown = requested.find((s) => !allowed.includes(s));
    if (unknown) {
      throw oauthError('invalid_scope', `Scope not allowed: ${unknown}`);
    }
    const scopes = requested.length ? requested : DEFAULT_SCOPES.filter((s) => allowed.includes(s));
    return { client, scopes: [...new Set(scopes)] };
  }

  @Public()
  @Get('.well-known/oauth-authorization-server')
  authorizationServerMetadata(@Req() req: Request) {
    const issuer = this.issuer(req);
    return {
      issuer,
      authorization_endpoint: `${issuer}/oauth/authorize`,
      token_endpoint: `${issuer}/oauth/token`,
      registration_endpoint: `${issuer}/oauth/register`,
      revocation_endpoint: `${issuer}/oauth/revoke`,
      scopes_supported: OAUTH_SCOPES,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none'],
      revocation_endpoint_auth_methods_supported: ['none'],
    };
  }

  // RFC 9728: the resource identifier (`${issuer}/mcp`) has a path component, so spec-compliant
  // clients look for its metadata at .well-known/oauth-protected-resource/mcp.
  @Public()
  @Get(['.well-known/oauth-protected-resource', '.well-known/oauth-protected-resource/mcp'])
  protectedResourceMetadata(@Req() req: Request) {
    const issuer = this.issuer(req);
    return {
      resource: `${issuer}/mcp`,
      authorization_servers: [issuer],
      scopes_supported: OAUTH_SCOPES,
      bearer_methods_supported: ['header'],
    };
  }

  /** Instructions an AI tool fetches when the user pastes the setup prompt from Settings. */
  @Public()
  @Get('agent-setup.md')
  agentSetup(@Req() req: Request, @Res() res: Response) {
    res
      .type('text/markdown; charset=utf-8')
      .set('Cache-Control', 'public, max-age=300')
      .send(buildAgentSetupDoc(this.canonicalResource(req)));
  }

  @Public()
  // Some clients (observed: Claude's connector) POST to the bare `/register` path instead of
  // following `registration_endpoint` from the metadata.
  @Post(['oauth/register', 'register'])
  // Anyone can register a client, so cap it per IP like lms (10/h).
  @Throttle({ default: { ttl: 3600000, limit: 10 } })
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() body: { client_name?: unknown; redirect_uris?: unknown }) {
    const name = typeof body.client_name === 'string' ? body.client_name.trim() : '';
    const redirectUris = Array.isArray(body.redirect_uris) ? body.redirect_uris : [];
    if (!name || redirectUris.length === 0) {
      throw oauthError('invalid_client_metadata', 'client_name and redirect_uris are required');
    }
    if (name.length > MAX_CLIENT_NAME || redirectUris.length > MAX_REDIRECT_URIS) {
      throw oauthError(
        'invalid_client_metadata',
        `client_name is limited to ${MAX_CLIENT_NAME} characters and redirect_uris to ${MAX_REDIRECT_URIS}`,
      );
    }

    for (const uri of redirectUris) {
      if (typeof uri !== 'string' || uri.length > MAX_REDIRECT_URI_LENGTH) {
        throw oauthError('invalid_redirect_uri', 'Each redirect_uri must be a URL string');
      }
      let parsed: URL;
      try {
        parsed = new URL(uri);
      } catch {
        throw oauthError('invalid_redirect_uri', `Invalid redirect_uri: ${uri}`);
      }
      const isLoopback = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
      if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLoopback)) {
        throw oauthError(
          'invalid_redirect_uri',
          `redirect_uri must be https (or http on localhost): ${uri}`,
        );
      }
      if (parsed.hash) {
        throw oauthError(
          'invalid_redirect_uri',
          `redirect_uri must not contain a fragment: ${uri}`,
        );
      }
    }

    const client = this.clientRepo.create({
      clientId: randomOpaqueToken(16),
      clientName: name,
      redirectUris: redirectUris as string[],
      scopes: OAUTH_SCOPES,
    });
    await this.clientRepo.save(client);

    return {
      client_id: client.clientId,
      client_name: client.clientName,
      redirect_uris: client.redirectUris,
      token_endpoint_auth_method: 'none',
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
    };
  }

  @Public()
  @Get('oauth/authorize')
  async authorize(
    @Query() q: Record<string, string | undefined>,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    // Nothing is redirected back to the client until the redirect_uri is known to be registered.
    const { client, scopes } = await this.resolveRequest(q.client_id, q.redirect_uri, q.scope);
    if (q.response_type !== 'code') {
      throw oauthError('unsupported_response_type', 'Only response_type=code is supported');
    }
    if (q.code_challenge_method !== 'S256' || !PKCE_CHALLENGE.test(q.code_challenge || '')) {
      throw oauthError('invalid_request', 'A PKCE S256 code_challenge is required');
    }
    this.assertValidResource(q.resource, req);

    const frontendUrl = this.configService.get<string>('app.frontendUrl');
    const params = new URLSearchParams({
      client_id: client.clientId,
      redirect_uri: q.redirect_uri as string,
      code_challenge: q.code_challenge as string,
      scope: scopes.join(' '),
      state: q.state || '',
    });
    return res.redirect(`${frontendUrl}/mcp/consent?${params.toString()}`);
  }

  /**
   * What the consent screen shows. Client name and redirect host come from the registration,
   * never from the URL, so a crafted link can't pass itself off as another app.
   */
  @Get('oauth/consent/details')
  async consentDetails(
    @CurrentUser('id') userId: string,
    @Query() q: Record<string, string | undefined>,
  ) {
    const { client, scopes } = await this.resolveRequest(q.client_id, q.redirect_uri, q.scope);
    const existing = await this.apiTokensService.liveGrantScopes(userId, client.clientId);
    return {
      clientName: client.clientName,
      redirectHost: new URL(q.redirect_uri as string).host,
      scopes,
      newScopes: existing ? scopes.filter((s) => !existing.includes(s)) : [],
      reapproval: existing !== null,
    };
  }

  // Behind the global JwtAuthGuard: the user must be signed in to approve a client's access.
  @Post('oauth/consent')
  async consent(@CurrentUser('id') userId: string, @Body() body: ConsentRequestBody) {
    const { client, scopes } = await this.resolveRequest(
      body.client_id,
      body.redirect_uri,
      body.scope,
    );
    if (!PKCE_CHALLENGE.test(body.code_challenge || '')) {
      throw new HttpException('Missing or malformed code_challenge', HttpStatus.BAD_REQUEST);
    }

    let granted = scopes;
    if (body.granted_scopes !== undefined) {
      if (!Array.isArray(body.granted_scopes) || body.granted_scopes.length === 0) {
        throw new HttpException('Select at least one permission to grant', HttpStatus.BAD_REQUEST);
      }
      const extra = body.granted_scopes.find((s) => !scopes.includes(s));
      if (extra) {
        throw new HttpException(`Scope was not requested: ${extra}`, HttpStatus.BAD_REQUEST);
      }
      granted = [...new Set(body.granted_scopes)];
    }

    const existing = await this.apiTokensService.liveGrantScopes(userId, client.clientId);
    if (existing && granted.some((s) => !existing.includes(s)) && !body.confirm_new_scopes) {
      throw new HttpException(
        'This app is asking for permissions it does not have yet. Confirm them to continue.',
        HttpStatus.CONFLICT,
      );
    }

    const rawCode = randomOpaqueToken(32);
    await this.codeRepo.save(
      this.codeRepo.create({
        codeHash: sha256Hex(rawCode),
        clientId: client.clientId,
        userId,
        redirectUri: body.redirect_uri as string,
        codeChallenge: body.code_challenge as string,
        scopes: granted,
        expiresAt: new Date(Date.now() + AUTH_CODE_TTL_MS),
        usedAt: null,
      }),
    );

    const redirectTo = new URL(body.redirect_uri as string);
    redirectTo.searchParams.set('code', rawCode);
    if (body.state) redirectTo.searchParams.set('state', body.state);
    return { redirectTo: redirectTo.toString() };
  }

  /** Deny goes through the server too, so it only ever redirects to a registered redirect_uri. */
  @Post('oauth/consent/deny')
  async deny(@Body() body: ConsentRequestBody) {
    await this.resolveRequest(body.client_id, body.redirect_uri, body.scope);
    const redirectTo = new URL(body.redirect_uri as string);
    redirectTo.searchParams.set('error', 'access_denied');
    if (body.state) redirectTo.searchParams.set('state', body.state);
    return { redirectTo: redirectTo.toString() };
  }

  @Public()
  @Post('oauth/token')
  @HttpCode(HttpStatus.OK)
  async token(
    @Body()
    body: {
      grant_type?: string;
      code?: string;
      redirect_uri?: string;
      client_id?: string;
      code_verifier?: string;
      refresh_token?: string;
      resource?: string;
    },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    res.set('Cache-Control', 'no-store').set('Pragma', 'no-cache');
    this.assertValidResource(body.resource, req);
    if (body.grant_type === 'authorization_code') {
      return tokenResponse(await this.exchangeAuthorizationCode(body));
    }
    if (body.grant_type === 'refresh_token') {
      return tokenResponse(await this.exchangeRefreshToken(body));
    }
    throw oauthError(
      'unsupported_grant_type',
      'Only authorization_code and refresh_token are supported',
    );
  }

  /** RFC 7009: always 200, whether or not the token existed. */
  @Public()
  @Post('oauth/revoke')
  @HttpCode(HttpStatus.OK)
  async revoke(@Body() body: { token?: unknown }) {
    if (typeof body.token === 'string' && body.token) {
      await this.apiTokensService.revokeByRawToken(body.token);
    }
    return {};
  }

  private async exchangeAuthorizationCode(body: {
    code?: string;
    redirect_uri?: string;
    client_id?: string;
    code_verifier?: string;
  }): Promise<OAuthTokenPair> {
    if (!body.code || !body.redirect_uri || !body.client_id || !body.code_verifier) {
      throw oauthError(
        'invalid_request',
        'code, redirect_uri, client_id and code_verifier are required',
      );
    }
    if (!PKCE_VERIFIER.test(body.code_verifier)) {
      throw oauthError('invalid_grant', 'Malformed code_verifier');
    }

    const codeHash = sha256Hex(body.code);
    // Consume atomically: two concurrent exchanges of one code can't both win.
    const consumed = await this.codeRepo
      .createQueryBuilder()
      .update(McpAuthCode)
      .set({ usedAt: () => 'now()' })
      .where('code_hash = :codeHash AND used_at IS NULL AND expires_at > now()', { codeHash })
      .returning('*')
      .execute();
    const row = consumed.raw[0] as
      | {
          id: string;
          client_id: string;
          user_id: string;
          redirect_uri: string;
          code_challenge: string;
          scopes: string[];
        }
      | undefined;

    if (!row) {
      // RFC 6749 §4.1.2: a replayed code revokes what it already issued.
      const used = await this.codeRepo.findOne({ where: { codeHash } });
      if (used?.usedAt) await this.apiTokensService.deleteGrant(used.id, used.userId);
      throw oauthError('invalid_grant', 'Authorization code is invalid, expired or already used');
    }
    if (row.client_id !== body.client_id || row.redirect_uri !== body.redirect_uri) {
      throw oauthError('invalid_grant', 'client_id or redirect_uri does not match the request');
    }
    if (!safeEqual(sha256Base64Url(body.code_verifier), row.code_challenge)) {
      throw oauthError('invalid_grant', 'code_verifier does not match code_challenge');
    }

    const client = await this.clientRepo.findOne({ where: { clientId: row.client_id } });
    return this.apiTokensService.issueOAuthPair({
      userId: row.user_id,
      clientId: row.client_id,
      grantId: row.id,
      scopes: row.scopes.length ? row.scopes : ['read'],
      label: client?.clientName || 'MCP client',
    });
  }

  private async exchangeRefreshToken(body: {
    refresh_token?: string;
    client_id?: string;
  }): Promise<OAuthTokenPair> {
    if (!body.refresh_token) {
      throw oauthError('invalid_request', 'refresh_token is required');
    }
    const invalid = () =>
      oauthError('invalid_grant', 'Refresh token is invalid, expired or revoked');

    const token = await this.apiTokensService.findByRawToken(body.refresh_token);
    if (!token || token.oauthKind !== 'refresh' || !token.oauthGrantId) throw invalid();
    if (token.revokedAt) {
      // A rotated-out refresh token came back: someone holds a copy. End the connection.
      await this.apiTokensService.deleteGrant(token.oauthGrantId, token.userId);
      throw invalid();
    }
    if (token.expiresAt && token.expiresAt.getTime() <= Date.now()) throw invalid();
    if (body.client_id && body.client_id !== token.oauthClientId) {
      throw oauthError('invalid_grant', 'client_id does not match this refresh token');
    }

    const pair = await this.apiTokensService.rotateOAuthRefresh(token, token.name);
    if (!pair) throw invalid();
    return pair;
  }
}
