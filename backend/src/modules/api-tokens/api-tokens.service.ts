import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { ApiToken, TokenScope } from '@database/entities/api-token.entity';
import { User } from '@database/entities';
import { CreateApiTokenDto, UpdateApiTokenDto } from './dto/api-token.dto';
import * as crypto from 'crypto';

@Injectable()
export class ApiTokensService {
  private readonly logger = new Logger(ApiTokensService.name);

  constructor(
    @InjectRepository(ApiToken)
    private apiTokenRepository: Repository<ApiToken>,
  ) {}

  private generateToken(): string {
    return `fms_${crypto.randomBytes(32).toString('hex')}`;
  }

  async create(userId: string, dto: CreateApiTokenDto): Promise<ApiToken> {
    const token = this.generateToken();

    const apiToken = this.apiTokenRepository.create({
      name: dto.name,
      token,
      scopes: dto.scopes,
      userId,
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      isActive: true,
    });

    const saved = await this.apiTokenRepository.save(apiToken);
    this.logger.log(`Created API token ${saved.id} for user ${userId}`);
    return saved;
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
      token.scopes = dto.scopes;
    }

    if (dto.expiresAt !== undefined) {
      token.expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : null;
    }

    if (dto.isActive !== undefined) {
      token.isActive = dto.isActive;
    }

    return this.apiTokenRepository.save(token);
  }

  async revoke(id: string, userId: string): Promise<void> {
    const token = await this.findOne(id, userId);
    token.isActive = false;
    await this.apiTokenRepository.save(token);
    this.logger.log(`Revoked API token ${id} for user ${userId}`);
  }

  async delete(id: string, userId: string): Promise<void> {
    const token = await this.findOne(id, userId);
    await this.apiTokenRepository.remove(token);
    this.logger.log(`Deleted API token ${id} for user ${userId}`);
  }

  async validateToken(tokenString: string): Promise<ApiToken | null> {
    const token = await this.apiTokenRepository.findOne({
      where: { token: tokenString },
      relations: ['user'],
    });

    if (!token) {
      return null;
    }

    if (!token.isActive) {
      this.logger.warn(`Attempt to use revoked token ${token.id}`);
      return null;
    }

    if (token.expiresAt && new Date(token.expiresAt) < new Date()) {
      this.logger.warn(`Attempt to use expired token ${token.id}`);
      return null;
    }

    token.lastUsedAt = new Date().toISOString();
    await this.apiTokenRepository.save(token);

    return token;
  }

  hasScope(token: ApiToken, requiredScopes: TokenScope[]): boolean {
    if (token.scopes.includes(TokenScope.ADMIN)) {
      return true;
    }
    return requiredScopes.every((scope) => token.scopes.includes(scope));
  }

  async getStats(userId: string): Promise<{ total: number; active: number; expired: number }> {
    const tokens = await this.findAllByUser(userId);
    const now = new Date();

    return {
      total: tokens.length,
      active: tokens.filter((t) => t.isActive && (!t.expiresAt || new Date(t.expiresAt) > now))
        .length,
      expired: tokens.filter((t) => t.expiresAt && new Date(t.expiresAt) <= now).length,
    };
  }
}
