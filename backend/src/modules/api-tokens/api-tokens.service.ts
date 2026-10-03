import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { ApiToken, ApiTokenScope } from '@database/entities';
import { CreateApiTokenDto, UpdateApiTokenDto } from './dto/api-token.dto';
import * as crypto from 'crypto';

@Injectable()
export class ApiTokensService {
  private readonly logger = new Logger(ApiTokensService.name);

  private generateToken(): { raw: string; prefix: string; hash: string } {
    const raw = `fms_${crypto.randomBytes(32).toString('hex')}`;
    const prefix = raw.substring(0, 16);
    const hash = crypto.createHash('sha256').update(raw).digest('hex');
    return { raw, prefix, hash };
  }

  constructor(
    @InjectRepository(ApiToken)
    private apiTokenRepository: Repository<ApiToken>,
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

  async findAllByUser(userId: string): Promise<ApiToken[]> {
    return this.apiTokenRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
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
    token.revokedAt = new Date();
    await this.apiTokenRepository.save(token);
    this.logger.log(`Revoked API token ${id} for user ${userId}`);
  }

  /** Revokes every still-active token of the user; returns how many were revoked. */
  async revokeAll(userId: string): Promise<number> {
    const { affected } = await this.apiTokenRepository.update(
      { userId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
    this.logger.log(`Revoked ${affected ?? 0} API tokens for user ${userId}`);
    return affected ?? 0;
  }

  /** Revokes a token by its raw value (holder proves ownership by presenting it), e.g. OAuth /revoke. */
  async revokeByRawToken(rawToken: string): Promise<void> {
    const hash = crypto.createHash('sha256').update(rawToken).digest('hex');
    await this.apiTokenRepository.update({ tokenHash: hash }, { revokedAt: new Date() });
  }

  async delete(id: string, userId: string): Promise<void> {
    const token = await this.findOne(id, userId);
    await this.apiTokenRepository.remove(token);
    this.logger.log(`Deleted API token ${id} for user ${userId}`);
  }

  async validateToken(tokenString: string): Promise<ApiToken | null> {
    const hash = crypto.createHash('sha256').update(tokenString).digest('hex');
    const token = await this.apiTokenRepository.findOne({
      where: { tokenHash: hash },
      relations: ['user'],
    });

    if (!token) {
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
