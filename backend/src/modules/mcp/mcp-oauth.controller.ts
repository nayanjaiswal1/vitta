import {
  Body,
  Controller,
  Get,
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
import { ApiTokensService } from '@modules/api-tokens/api-tokens.service';
import { Public } from '@common/decorators/public.decorator';
import { CurrentUser } from '@common/decorators/current-user.decorator';

const AUTH_CODE_TTL_MS = 10 * 60 * 1000;
const ACCESS_TOKEN_TTL_MS = 60 * 60 * 1000;
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function randomOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}
function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}
function sha256Base64Url(value: string): string {
  return crypto.createHash('sha256').update(value).digest('base64url');
}
function originOf(req: Request): string {
  return `${req.protocol}://${req.get('host')}`;
}

/**
 * RFC 8707 resource indicator: this deployment protects exactly one resource (the MCP
 * endpoint), so there's nothing to look up — a client's declared `resource` is valid
 * iff it's this canonical URI. Validated (not persisted) at both /authorize and
 * /token, so a token obtained here can't be replayed against a different server the
 * client confused it for.
 */
function canonicalResource(req: Request): string {
  return `${originOf(req)}/mcp`;
}

function assertValidResource(resource: string | undefined, req: Request): void {
  if (resource && resource !== canonicalResource(req)) {
    throw new HttpException(
      `resource must be ${canonicalResource(req)}, got: ${resource}`,
      HttpStatus.BAD_REQUEST,
    );
  }
}

/**
 * OAuth 2.1 + PKCE + RFC7591 Dynamic Client Registration, scoped to letting an MCP
 * client (Claude Desktop, claude.ai) connect to the JSON-RPC transport at POST /mcp
 * (mcp-jsonrpc.controller.ts). Public clients only — FMS never issues a client secret;
 * every authorization_code grant must present a PKCE S256 verifier instead. Access and
 * refresh tokens are stored as ordinary rows in api_tokens (ApiTokensService), so an
 * OAuth-issued token is revocable from the same UI as a manually-created API token.
 */
@Controller()
export class McpOAuthController {
  constructor(
    @InjectRepository(McpOAuthClient) private readonly clientRepo: Repository<McpOAuthClient>,
    @InjectRepository(McpAuthCode) private readonly codeRepo: Repository<McpAuthCode>,
    private readonly apiTokensService: ApiTokensService,
    private readonly configService: ConfigService,
  ) {}

  @Public()
  @Get('.well-known/oauth-authorization-server')
  authorizationServerMetadata(@Req() req: Request) {
    const issuer = originOf(req);
    return {
      issuer,
      authorization_endpoint: `${issuer}/oauth/authorize`,
      token_endpoint: `${issuer}/oauth/token`,
      registration_endpoint: `${issuer}/oauth/register`,
      revocation_endpoint: `${issuer}/oauth/revoke`,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none'],
    };
  }

  // RFC 9728: since the protected resource's identifier (`${issuer}/mcp`) has a path
  // component, spec-compliant clients look for its metadata at
  // .well-known/oauth-protected-resource/mcp, not the bare .well-known path.
  @Public()
  @Get(['.well-known/oauth-protected-resource', '.well-known/oauth-protected-resource/mcp'])
  protectedResourceMetadata(@Req() req: Request) {
    const issuer = originOf(req);
    return {
      resource: `${issuer}/mcp`,
      authorization_servers: [issuer],
      scopes_supported: ['read', 'write'],
      bearer_methods_supported: ['header'],
    };
  }

  @Public()
  // Some MCP/OAuth clients (observed: Claude's connector) POST to the bare
  // conventional `/register` path instead of following `registration_endpoint` from
  // the .well-known metadata. Alias it rather than relying on clients reading metadata.
  @Post(['oauth/register', 'register'])
  async register(@Body() body: { client_name?: string; redirect_uris?: string[] }) {
    const redirectUris = body.redirect_uris || [];
    if (!body.client_name || redirectUris.length === 0) {
      throw new HttpException('client_name and redirect_uris are required', HttpStatus.BAD_REQUEST);
    }

    for (const uri of redirectUris) {
      let parsed: URL;
      try {
        parsed = new URL(uri);
      } catch {
        throw new HttpException(`Invalid redirect_uri: ${uri}`, HttpStatus.BAD_REQUEST);
      }
      const isLoopback = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
      if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLoopback)) {
        throw new HttpException(
          `redirect_uri must be https (or http on localhost): ${uri}`,
          HttpStatus.BAD_REQUEST,
        );
      }
      if (parsed.hash) {
        throw new HttpException(
          `redirect_uri must not contain a fragment: ${uri}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    }

    const client = this.clientRepo.create({
      clientId: randomOpaqueToken(16),
      clientName: body.client_name,
      redirectUris,
      // DCR never grants admin scope; that stays a manual grant via the API tokens UI.
      scopes: ['read', 'write'],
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
    @Query('response_type') responseType: string,
    @Query('client_id') clientId: string,
    @Query('redirect_uri') redirectUri: string,
    @Query('code_challenge') codeChallenge: string,
    @Query('code_challenge_method') codeChallengeMethod: string,
    @Query('scope') scope: string,
    @Query('state') state: string,
    @Query('resource') resource: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const client = clientId ? await this.clientRepo.findOne({ where: { clientId } }) : null;
    if (
      responseType !== 'code' ||
      !client ||
      !redirectUri ||
      !client.redirectUris.includes(redirectUri) ||
      codeChallengeMethod !== 'S256' ||
      !codeChallenge
    ) {
      throw new HttpException('Invalid authorization request', HttpStatus.BAD_REQUEST);
    }
    assertValidResource(resource, req);

    const frontendUrl = this.configService.get<string>('app.frontendUrl');
    const params = new URLSearchParams({
      client_id: clientId,
      client_name: client.clientName,
      redirect_uri: redirectUri,
      code_challenge: codeChallenge,
      scope: scope || 'read write',
      state: state || '',
    });
    return res.redirect(`${frontendUrl}/mcp/consent?${params.toString()}`);
  }

  // No @Public() — this one deliberately runs behind the global JwtAuthGuard: the user
  // must be logged in with a real session to approve a client's access.
  @Post('oauth/consent')
  async consent(
    @CurrentUser('id') userId: string,
    @Body()
    body: {
      client_id: string;
      redirect_uri: string;
      code_challenge: string;
      scope?: string;
      state?: string;
    },
  ) {
    const client = await this.clientRepo.findOne({ where: { clientId: body.client_id } });
    if (
      !client ||
      !body.redirect_uri ||
      !client.redirectUris.includes(body.redirect_uri) ||
      !body.code_challenge
    ) {
      throw new HttpException('Invalid consent request', HttpStatus.BAD_REQUEST);
    }

    const requestedScopes = (body.scope || 'read write').split(' ').filter(Boolean);
    const grantedScopes = requestedScopes.filter((s) => client.scopes.includes(s));

    const rawCode = randomOpaqueToken(32);
    const authCode = this.codeRepo.create({
      codeHash: sha256Hex(rawCode),
      clientId: client.clientId,
      userId,
      redirectUri: body.redirect_uri,
      codeChallenge: body.code_challenge,
      scopes: grantedScopes,
      expiresAt: new Date(Date.now() + AUTH_CODE_TTL_MS),
      usedAt: null,
    });
    await this.codeRepo.save(authCode);

    const redirectTo = new URL(body.redirect_uri);
    redirectTo.searchParams.set('code', rawCode);
    if (body.state) redirectTo.searchParams.set('state', body.state);
    return { redirectTo: redirectTo.toString() };
  }

  @Public()
  @Post('oauth/token')
  async token(
    @Body()
    body: {
      grant_type: string;
      code?: string;
      redirect_uri?: string;
      client_id?: string;
      code_verifier?: string;
      refresh_token?: string;
      resource?: string;
    },
    @Req() req: Request,
  ) {
    assertValidResource(body.resource, req);
    if (body.grant_type === 'authorization_code') {
      return this.exchangeAuthorizationCode(body);
    }
    if (body.grant_type === 'refresh_token') {
      return this.exchangeRefreshToken(body);
    }
    throw new HttpException('Unsupported grant_type', HttpStatus.BAD_REQUEST);
  }

  @Public()
  @Post('oauth/revoke')
  async revoke(@Body() body: { token?: string }) {
    if (body.token) {
      await this.apiTokensService.revokeByRawToken(body.token);
    }
    return { revoked: true };
  }

  private async exchangeAuthorizationCode(body: {
    code?: string;
    redirect_uri?: string;
    client_id?: string;
    code_verifier?: string;
  }) {
    if (!body.code || !body.redirect_uri || !body.client_id || !body.code_verifier) {
      throw new HttpException('Missing required parameters', HttpStatus.BAD_REQUEST);
    }

    const authCode = await this.codeRepo.findOne({ where: { codeHash: sha256Hex(body.code) } });
    const valid =
      authCode &&
      !authCode.usedAt &&
      authCode.expiresAt.getTime() > Date.now() &&
      authCode.clientId === body.client_id &&
      authCode.redirectUri === body.redirect_uri &&
      sha256Base64Url(body.code_verifier) === authCode.codeChallenge;

    if (!valid) {
      throw new HttpException('Invalid or expired authorization code', HttpStatus.BAD_REQUEST);
    }

    authCode.usedAt = new Date();
    await this.codeRepo.save(authCode);

    return this.issueTokenPair(authCode.userId, authCode.clientId, authCode.scopes);
  }

  private async exchangeRefreshToken(body: { refresh_token?: string; client_id?: string }) {
    if (!body.refresh_token || !body.client_id) {
      throw new HttpException('Missing required parameters', HttpStatus.BAD_REQUEST);
    }

    const token = await this.apiTokensService.validateToken(body.refresh_token);
    if (!token || !token.name.endsWith(`mcp:${body.client_id}:refresh`)) {
      throw new HttpException('Invalid refresh token', HttpStatus.BAD_REQUEST);
    }

    // Rotate: the old refresh token is single-use.
    await this.apiTokensService.revoke(token.id, token.userId);
    return this.issueTokenPair(token.userId, body.client_id, token.scopes);
  }

  /**
   * Names tokens `<app name> · mcp:<clientId>:<kind>` — shows up recognizably in the
   * existing Settings > API Tokens list (no separate "connected apps" UI needed), while
   * the `mcp:<clientId>:<kind>` suffix stays a stable, parseable match key for refresh.
   */
  private async issueTokenPair(userId: string, clientId: string, scopes: string[]) {
    const grantedScopes = scopes.length ? scopes : ['read'];
    const client = await this.clientRepo.findOne({ where: { clientId } });
    const label = client?.clientName || 'MCP client';

    const access = await this.apiTokensService.create(userId, {
      name: `${label} · mcp:${clientId}:access`,
      scopes: grantedScopes as any,
      expiresAt: new Date(Date.now() + ACCESS_TOKEN_TTL_MS).toISOString(),
    });
    const refresh = await this.apiTokensService.create(userId, {
      name: `${label} · mcp:${clientId}:refresh`,
      scopes: grantedScopes as any,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS).toISOString(),
    });

    return {
      access_token: access.rawToken,
      token_type: 'Bearer',
      expires_in: ACCESS_TOKEN_TTL_MS / 1000,
      refresh_token: refresh.rawToken,
      scope: grantedScopes.join(' '),
    };
  }
}
