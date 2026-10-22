"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var ApiTokensService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiTokensService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const crypto = __importStar(require("crypto"));
let ApiTokensService = ApiTokensService_1 = class ApiTokensService {
    generateToken() {
        const raw = `fms_${crypto.randomBytes(32).toString('hex')}`;
        const prefix = raw.substring(0, 16);
        const hash = crypto.createHash('sha256').update(raw).digest('hex');
        return { raw, prefix, hash };
    }
    constructor(apiTokenRepository) {
        this.apiTokenRepository = apiTokenRepository;
        this.logger = new common_1.Logger(ApiTokensService_1.name);
    }
    async create(userId, dto) {
        const { raw, prefix, hash } = this.generateToken();
        const apiToken = this.apiTokenRepository.create({
            name: dto.name,
            tokenPrefix: prefix,
            tokenHash: hash,
            scopes: dto.scopes,
            userId,
            expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
            revokedAt: null,
        });
        const saved = await this.apiTokenRepository.save(apiToken);
        this.logger.log(`Created API token ${saved.id} for user ${userId}`);
        return Object.assign(saved, { rawToken: raw });
    }
    async findAllByUser(userId) {
        return this.apiTokenRepository.find({
            where: { userId },
            order: { createdAt: 'DESC' },
        });
    }
    async findOne(id, userId) {
        const token = await this.apiTokenRepository.findOne({
            where: { id, userId },
        });
        if (!token) {
            throw new common_1.NotFoundException('API token not found');
        }
        return token;
    }
    async update(id, userId, dto) {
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
            token.revokedAt = dto.isActive ? null : new Date();
        }
        return this.apiTokenRepository.save(token);
    }
    async revoke(id, userId) {
        const token = await this.findOne(id, userId);
        token.revokedAt = new Date();
        await this.apiTokenRepository.save(token);
        this.logger.log(`Revoked API token ${id} for user ${userId}`);
    }
    async revokeAll(userId) {
        const { affected } = await this.apiTokenRepository.update({ userId, revokedAt: (0, typeorm_2.IsNull)() }, { revokedAt: new Date() });
        this.logger.log(`Revoked ${affected ?? 0} API tokens for user ${userId}`);
        return affected ?? 0;
    }
    async revokeByRawToken(rawToken) {
        const hash = crypto.createHash('sha256').update(rawToken).digest('hex');
        await this.apiTokenRepository.update({ tokenHash: hash }, { revokedAt: new Date() });
    }
    async delete(id, userId) {
        const token = await this.findOne(id, userId);
        await this.apiTokenRepository.remove(token);
        this.logger.log(`Deleted API token ${id} for user ${userId}`);
    }
    async validateToken(tokenString) {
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
    hasScope(token, requiredScopes) {
        if (token.scopes.includes(entities_1.ApiTokenScope.ADMIN)) {
            return true;
        }
        return requiredScopes.every((scope) => token.scopes.includes(scope));
    }
    async getStats(userId) {
        const tokens = await this.findAllByUser(userId);
        const now = new Date();
        return {
            total: tokens.length,
            active: tokens.filter((t) => t.revokedAt === null && (!t.expiresAt || new Date(t.expiresAt) > now)).length,
            expired: tokens.filter((t) => t.expiresAt && new Date(t.expiresAt) <= now).length,
        };
    }
};
exports.ApiTokensService = ApiTokensService;
exports.ApiTokensService = ApiTokensService = ApiTokensService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.ApiToken)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], ApiTokensService);
