import { BadRequestException, Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, EntityManager, In, IsNull, Not, Repository } from 'typeorm';
import { ApiToken, ApiTokenScope } from '@database/entities';
import { CreateApiTokenDto, UpdateApiTokenDto } from './dto/api-token.dto';
import * as crypto from 'crypto';

const OAUTH_ACCESS_TTL_MS = 60 * 60 * 1000;
const OAUTH_REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export interface OAuthGrantParams {
  userId: string;
  clientId: string;
  grantId: string;
  scopes: string[];
  label: string;
}

export interface OAuthTokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  scopes: string[];
}

function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

@Injectable()
export class ApiTokensService {
  private readonly logger = new Logger(ApiTokensService.name);

  private generateToken(): { raw: string; prefix: string; hash: string } {
    const raw = `fms_${crypto.randomBytes(32).toString('hex')}`;
    const prefix = raw.substring(0, 16);
    return { raw, prefix, hash: hashToken(raw) };
  }

  constructor(
    @InjectRepository(ApiToken)
    private apiTokenRepository: Repository<ApiToken>,
    private dataSource: DataSource,
  ) {}

  async create(userId: string, dto: CreateApiTokenDto): Promise<ApiToken & { rawToken: string }> {
    const { raw, prefix, hash } = this.generateToken();

    const apiToken = this.apiTokenRepository.create({
      name: dto.name,
      tokenPrefix: prefix,
      tokenHash: hash,
      scopes: dto.scopes as ApiTokenScope[],
      userId,
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      revokedAt: null,
    });

    const saved = await this.apiTokenRepository.save(apiToken);
    this.logger.log(`Created API token ${saved.id} for user ${userId}`);
    // Attach the raw token for one-time display
    return Object.assign(saved, { rawToken: raw });
  }

  /**
   * Hand-made tokens plus one row per live OAuth connection (its refresh token). Short-lived
   * access tokens and the rotated-out refresh token kept for reuse detection are plumbing, not
   * something the user manages, so they stay out of the list.
   */
  async findAllByUser(userId: string): Promise<ApiToken[]> {
    return this.apiTokenRepository
      .createQueryBuilder('t')
      .where('t.userId = :userId', { userId })
      .andWhere(
        new Brackets((b) => {
          b.where('t.oauthKind IS NULL').orWhere("t.oauthKind = 'refresh' AND t.revokedAt IS NULL");
        }),
      )
      .orderBy('t.createdAt', 'DESC')
      .getMany();
  }

  async findOne(id: string, userId: string): Promise<ApiToken> {
    const token = await this.apiTokenRepository.findOne({
      where: { id, userId },
    });

    if (!token) {
      throw new NotFoundException('API token not found');
    }

    return token;
  }

  async update(id: string, userId: string, dto: UpdateApiTokenDto): Promise<ApiToken> {
    const token = await this.findOne(id, userId);
    if (token.oauthKind) {
      throw new BadRequestException('A connected app cannot be edited; revoke it instead');
    }

    if (dto.name) {
      token.name = dto.name;
    }

    if (dto.scopes) {
      token.scopes = dto.scopes as ApiTokenScope[];
    }

    if (dto.expiresAt !== undefined) {
      token.expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : null;
    }

    if (dto.isActive !== undefined) {
      // isActive = revokedAt is null
      token.revokedAt = dto.isActive ? null : new Date();
    }

    return this.apiTokenRepository.save(token);
  }

  async revoke(id: string, userId: string): Promise<void> {
    const token = await this.findOne(id, userId);
    if (token.oauthGrantId) {
      await this.deleteGrant(token.oauthGrantId, userId);
      this.logger.log(`Revoked OAuth grant ${token.oauthGrantId} for user ${userId}`);
      return;
    }
    token.revokedAt = new Date();
    await this.apiTokenRepository.save(token);
    this.logger.log(`Revoked API token ${id} for user ${userId}`);
  }

  /** Revokes every still-active token of the user; returns how many were revoked. */
  async revokeAll(userId: string): Promise<number> {
    const revoked = await this.dataSource.transaction(async (m) => {
      const liveGrants = await m.count(ApiToken, {
        where: { userId, oauthKind: 'refresh', revokedAt: IsNull() },
      });
      await m.delete(ApiToken, { userId, oauthGrantId: Not(IsNull()) });
      const { affected } = await m.update(
        ApiToken,
        { userId, revokedAt: IsNull() },
        { revokedAt: new Date() },
      );
      return liveGrants + (affected ?? 0);
    });
    this.logger.log(`Revoked ${revoked} API tokens for user ${userId}`);
    return revoked;
  }

  /**
   * RFC 7009 revocation by raw value (the holder proves ownership by presenting it). A refresh
   * token ends its whole grant; an access token ends only itself.
   */
  async revokeByRawToken(rawToken: string): Promise<void> {
    const token = await this.findByRawToken(rawToken);
    if (!token) return;
    if (token.oauthKind === 'refresh' && token.oauthGrantId) {
      await this.deleteGrant(token.oauthGrantId, token.userId);
      return;
    }
    await this.apiTokenRepository.update({ id: token.id }, { revokedAt: new Date() });
  }

  async delete(id: string, userId: string): Promise<void> {
    const token = await this.findOne(id, userId);
    if (token.oauthGrantId) {
      await this.deleteGrant(token.oauthGrantId, userId);
    } else {
      await this.apiTokenRepository.remove(token);
    }
    this.logger.log(`Deleted API token ${id} for user ${userId}`);
  }

  /**
   * Deletes the user's tokens with these ids in one statement; a connected app takes its whole
   * grant with it. Ids that are not the user's are ignored. Returns how many listed ids matched.
   */
  async deleteMany(ids: string[], userId: string): Promise<number> {
    return this.dataSource.transaction(async (m) => {
      const rows = await m.find(ApiToken, {
        where: { userId, id: In(ids) },
        select: { id: true, oauthGrantId: true },
      });
      if (rows.length === 0) return 0;
      const grants = [...new Set(rows.map((r) => r.oauthGrantId).filter((g): g is string => !!g))];
      await m
        .createQueryBuilder()
        .delete()
        .from(ApiToken)
        .where('user_id = :userId', { userId })
        .andWhere(
          new Brackets((b) => {
            b.where('id IN (:...ids)', { ids: rows.map((r) => r.id) });
            if (grants.length) b.orWhere('oauth_grant_id IN (:...grants)', { grants });
          }),
        )
        .execute();
      this.logger.log(`Deleted ${rows.length} API tokens for user ${userId}`);
      return rows.length;
    });
  }

  /** Looks a token up by raw value whatever its state; for OAuth bookkeeping, not for auth. */
  async findByRawToken(rawToken: string): Promise<ApiToken | null> {
    return this.apiTokenRepository.findOne({ where: { tokenHash: hashToken(rawToken) } });
  }

  async deleteGrant(grantId: string, userId: string, manager?: EntityManager): Promise<void> {
    await (manager ?? this.apiTokenRepository.manager).delete(ApiToken, {
      oauthGrantId: grantId,
      userId,
    });
  }

  /** Scopes the user already granted this client on a live connection, or null if none. */
  async liveGrantScopes(userId: string, clientId: string): Promise<string[] | null> {
    const rows = await this.apiTokenRepository.find({
      where: { userId, oauthClientId: clientId, oauthKind: 'refresh', revokedAt: IsNull() },
      select: { scopes: true },
    });
    if (rows.length === 0) return null;
    return [...new Set(rows.flatMap((r) => r.scopes))];
  }

  async issueOAuthPair(
    params: OAuthGrantParams,
    manager: EntityManager = this.apiTokenRepository.manager,
  ): Promise<OAuthTokenPair> {
    const scopes = params.scopes as ApiTokenScope[];
    const now = Date.now();
    const make = (kind: 'access' | 'refresh', ttl: number) => {
      const { raw, prefix, hash } = this.generateToken();
      const row = manager.create(ApiToken, {
        name: params.label.slice(0, 200),
        tokenPrefix: prefix,
        tokenHash: hash,
        scopes,
        userId: params.userId,
        expiresAt: new Date(now + ttl),
        revokedAt: null,
        oauthClientId: params.clientId,
        oauthGrantId: params.grantId,
        oauthKind: kind,
      });
      return { raw, row };
    };
    const access = make('access', OAUTH_ACCESS_TTL_MS);
    const refresh = make('refresh', OAUTH_REFRESH_TTL_MS);
    await manager.save(ApiToken, [access.row, refresh.row]);
    return {
      accessToken: access.raw,
      refreshToken: refresh.raw,
      expiresIn: OAUTH_ACCESS_TTL_MS / 1000,
      scopes: params.scopes,
    };
  }

  /**
   * Single-use refresh rotation. The presented token is marked revoked (kept as the reuse
   * tripwire), every older token of the grant is dropped, and a new pair is issued, all in one
   * transaction. Returns null when another request already rotated this token.
   */
  async rotateOAuthRefresh(token: ApiToken, label: string): Promise<OAuthTokenPair | null> {
    if (token.oauthKind !== 'refresh' || !token.oauthGrantId || !token.oauthClientId) return null;
    const grantId = token.oauthGrantId;
    const clientId = token.oauthClientId;
    return this.dataSource.transaction(async (m) => {
      const { affected } = await m
        .createQueryBuilder()
        .update(ApiToken)
        .set({ revokedAt: () => 'now()' })
        .where('id = :id AND revoked_at IS NULL', { id: token.id })
        .execute();
      if (!affected) return null;
      await m
        .createQueryBuilder()
        .delete()
        .from(ApiToken)
        .where('oauth_grant_id = :grantId AND id <> :id', { grantId, id: token.id })
        .execute();
      return this.issueOAuthPair(
        { userId: token.userId, clientId, grantId, scopes: token.scopes, label },
        m,
      );
    });
  }

  async validateToken(tokenString: string): Promise<ApiToken | null> {
    const token = await this.apiTokenRepository.findOne({
      where: { tokenHash: hashToken(tokenString) },
      relations: { user: true },
    });

    if (!token) {
      return null;
    }

    if (token.oauthKind === 'refresh') {
      this.logger.warn(`Refresh token ${token.id} presented as a bearer credential`);
      return null;
    }

    if (token.revokedAt !== null) {
      this.logger.warn(`Attempt to use revoked token ${token.id}`);
      return null;
    }

    if (token.expiresAt && new Date(token.expiresAt) < new Date()) {
      this.logger.warn(`Attempt to use expired token ${token.id}`);
      return null;
    }

    token.lastUsedAt = new Date();
    await this.apiTokenRepository.update(token.id, { lastUsedAt: token.lastUsedAt });

    return token;
  }

  hasScope(token: ApiToken, requiredScopes: ApiTokenScope[]): boolean {
    if (token.scopes.includes(ApiTokenScope.ADMIN)) {
      return true;
    }
    return requiredScopes.every((scope) => token.scopes.includes(scope));
  }

  async getStats(userId: string): Promise<{ total: number; active: number; expired: number }> {
    const tokens = await this.findAllByUser(userId);
    const now = new Date();

    return {
      total: tokens.length,
      active: tokens.filter(
        (t) => t.revokedAt === null && (!t.expiresAt || new Date(t.expiresAt) > now),
      ).length,
      expired: tokens.filter((t) => t.expiresAt && new Date(t.expiresAt) <= now).length,
    };
  }
}
