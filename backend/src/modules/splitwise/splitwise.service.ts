import { BadRequestException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OAuthConnection, OAuthProvider } from '@database/entities';
import { SplitwiseClient, SplitwiseUser } from './splitwise.client';

const AUTHORIZE_URL = 'https://secure.splitwise.com/oauth/authorize';
const TOKEN_URL = 'https://secure.splitwise.com/oauth/token';
const STATE_PURPOSE = 'splitwise_oauth';

interface SplitwiseStatePayload {
  uid: string;
  purpose: typeof STATE_PURPOSE;
}

/**
 * OAuth connect/callback/status/disconnect for Splitwise. Sync (pulling groups/expenses) is
 * handled separately by SplitwiseSyncService — this service only owns the token lifecycle.
 */
@Injectable()
export class SplitwiseService {
  private readonly logger = new Logger(SplitwiseService.name);

  constructor(
    @InjectRepository(OAuthConnection)
    private readonly connectionRepository: Repository<OAuthConnection>,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    private readonly client: SplitwiseClient,
  ) {}

  private getClientId(): string {
    const clientId = this.configService.get<string>('SPLITWISE_CLIENT_ID');
    if (!clientId) {
      throw new BadRequestException('Splitwise integration is not configured');
    }
    return clientId;
  }

  private getClientSecret(): string {
    const secret = this.configService.get<string>('SPLITWISE_CLIENT_SECRET');
    if (!secret) {
      throw new BadRequestException('Splitwise integration is not configured');
    }
    return secret;
  }

  private getRedirectUri(): string {
    return (
      this.configService.get<string>('SPLITWISE_REDIRECT_URI') ||
      `${this.configService.get<string>('FRONTEND_URL')}/splitwise/callback`
    );
  }

  /** Signs a short-lived state binding this OAuth attempt to the requesting user. */
  private signState(userId: string): string {
    const payload: SplitwiseStatePayload = { uid: userId, purpose: STATE_PURPOSE };
    return this.jwtService.sign(payload, { expiresIn: '10m' });
  }

  private verifyState(state: string): SplitwiseStatePayload {
    try {
      const payload = this.jwtService.verify<SplitwiseStatePayload>(state);
      if (payload.purpose !== STATE_PURPOSE || !payload.uid) {
        throw new Error('Wrong state purpose');
      }
      return payload;
    } catch (error) {
      this.logger.warn(`Rejected Splitwise OAuth state: ${(error as Error).message}`);
      throw new BadRequestException('Invalid or expired Splitwise authorization state');
    }
  }

  getConnectUrl(userId: string): { url: string } {
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.getClientId(),
      redirect_uri: this.getRedirectUri(),
      state: this.signState(userId),
    });
    return { url: `${AUTHORIZE_URL}?${params.toString()}` };
  }

  private async exchangeCodeForToken(
    code: string,
  ): Promise<{ accessToken: string; refreshToken: string | null; expiresAt: Date | null }> {
    const response = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: this.getRedirectUri(),
        client_id: this.getClientId(),
        client_secret: this.getClientSecret(),
      }).toString(),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      this.logger.error(`Splitwise token exchange failed (${response.status}): ${body}`);
      throw new BadRequestException('Failed to exchange Splitwise authorization code');
    }

    const data = (await response.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
    };

    if (!data.access_token) {
      throw new BadRequestException('Splitwise did not return an access token');
    }

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? null,
      expiresAt: data.expires_in ? new Date(Date.now() + data.expires_in * 1000) : null,
    };
  }

  /**
   * Exchanges the code, verifies the state, and upserts the OAuthConnection row. If
   * `requestUserId` is provided (the POST path, hit from an authenticated SPA page), it must
   * match the user the state was signed for — defends against a CSRF'd OAuth completion.
   */
  async handleCallback(
    code: string,
    state: string,
    requestUserId?: string,
  ): Promise<OAuthConnection> {
    const { uid: userId } = this.verifyState(state);
    if (requestUserId && requestUserId !== userId) {
      throw new UnauthorizedException('Splitwise authorization state does not match this user');
    }

    const tokenData = await this.exchangeCodeForToken(code);
    const splitwiseUser = await this.client.getCurrentUser(tokenData.accessToken);

    return this.upsertConnection(
      userId,
      splitwiseUser,
      tokenData.accessToken,
      tokenData.refreshToken,
      tokenData.expiresAt,
    );
  }

  /**
   * Alternate connect path for a personal Splitwise "API key" (some Splitwise apps only issue
   * a Consumer Key/Secret + a personal API key, with no OAuth redirect_uri configured — see
   * https://secure.splitwise.com/apps). The key is used directly as the bearer token; there's
   * no refresh token or expiry, so `ensureFreshAccessToken` just returns it unchanged. Sync
   * doesn't care which path produced the stored token — both land in the same OAuthConnection
   * row.
   */
  async connectWithApiKey(userId: string, apiKey: string): Promise<OAuthConnection> {
    let splitwiseUser: SplitwiseUser;
    try {
      splitwiseUser = await this.client.getCurrentUser(apiKey);
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw new BadRequestException('Invalid Splitwise API key');
      }
      throw error;
    }

    return this.upsertConnection(userId, splitwiseUser, apiKey, null, null);
  }

  private async upsertConnection(
    userId: string,
    splitwiseUser: SplitwiseUser,
    accessToken: string,
    refreshToken: string | null,
    tokenExpiresAt: Date | null,
  ): Promise<OAuthConnection> {
    let connection = await this.connectionRepository.findOne({
      where: { userId, provider: OAuthProvider.SPLITWISE },
    });

    if (!connection) {
      connection = this.connectionRepository.create({
        userId,
        provider: OAuthProvider.SPLITWISE,
      });
    }

    connection.email = splitwiseUser.email || `splitwise-user-${splitwiseUser.id}`;
    connection.providerAccountId = String(splitwiseUser.id);
    connection.accessToken = accessToken;
    connection.refreshToken = refreshToken;
    connection.tokenExpiresAt = tokenExpiresAt;
    connection.isActive = true;
    connection.metadata = {
      firstName: splitwiseUser.first_name,
      lastName: splitwiseUser.last_name,
    };

    await this.connectionRepository.save(connection);
    this.logger.log(`Splitwise connected for user ${userId} (splitwise user ${splitwiseUser.id})`);
    return connection;
  }

  async getStatus(userId: string) {
    const connection = await this.connectionRepository.findOne({
      where: { userId, provider: OAuthProvider.SPLITWISE },
    });

    if (!connection) {
      return { connected: false as const };
    }

    return {
      connected: true as const,
      isActive: connection.isActive,
      email: connection.email,
      lastSyncedAt: connection.lastSyncedAt,
      connectedAt: connection.createdAt,
    };
  }

  /**
   * Returns a usable access token, refreshing it first if it's expired and a refresh token
   * is on file. Splitwise-issued tokens don't always expire, so `tokenExpiresAt` may be null
   * — in that case the existing token is assumed valid (no refresh possible without an
   * expiry anyway).
   */
  async ensureFreshAccessToken(connection: OAuthConnection): Promise<string> {
    const isExpired = connection.tokenExpiresAt ? connection.tokenExpiresAt <= new Date() : false;
    if (!isExpired || !connection.refreshToken) {
      return connection.accessToken!;
    }

    const response = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: connection.refreshToken,
        client_id: this.getClientId(),
        client_secret: this.getClientSecret(),
      }).toString(),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      this.logger.error(`Splitwise token refresh failed (${response.status}): ${body}`);
      throw new UnauthorizedException('Splitwise session expired; please reconnect');
    }

    const data = (await response.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
    };
    if (!data.access_token) {
      throw new UnauthorizedException('Splitwise session expired; please reconnect');
    }

    connection.accessToken = data.access_token;
    if (data.refresh_token) connection.refreshToken = data.refresh_token;
    connection.tokenExpiresAt = data.expires_in
      ? new Date(Date.now() + data.expires_in * 1000)
      : null;
    await this.connectionRepository.save(connection);

    return connection.accessToken;
  }

  /** Deactivates the connection without deleting previously imported groups/entries. */
  async disconnect(userId: string): Promise<void> {
    const connection = await this.connectionRepository.findOne({
      where: { userId, provider: OAuthProvider.SPLITWISE },
    });
    if (!connection) {
      return;
    }
    connection.isActive = false;
    connection.accessToken = null;
    connection.refreshToken = null;
    await this.connectionRepository.save(connection);
    this.logger.log(`Splitwise disconnected for user ${userId} (imported data kept)`);
  }
}
