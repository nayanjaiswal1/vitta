"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiTokensController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const entities_1 = require("../../database/entities");
const api_tokens_service_1 = require("./api-tokens.service");
const api_token_dto_1 = require("./dto/api-token.dto");
let ApiTokensController = class ApiTokensController {
    constructor(apiTokensService) {
        this.apiTokensService = apiTokensService;
    }
    async create(user, dto) {
        const token = await this.apiTokensService.create(user.id, dto);
        return {
            id: token.id,
            name: token.name,
            token: token.rawToken,
            tokenPrefix: token.tokenPrefix,
            scopes: token.scopes,
            expiresAt: token.expiresAt,
            isActive: token.revokedAt === null,
            lastUsedAt: token.lastUsedAt,
            createdAt: token.createdAt,
        };
    }
    async findAll(user) {
        const tokens = await this.apiTokensService.findAllByUser(user.id);
        return tokens.map((token) => ({
            id: token.id,
            name: token.name,
            tokenPrefix: token.tokenPrefix,
            scopes: token.scopes,
            expiresAt: token.expiresAt,
            isActive: token.revokedAt === null,
            lastUsedAt: token.lastUsedAt,
            createdAt: token.createdAt,
        }));
    }
    async getStats(user) {
        return this.apiTokensService.getStats(user.id);
    }
    async findOne(user, id) {
        const token = await this.apiTokensService.findOne(id, user.id);
        return {
            id: token.id,
            name: token.name,
            tokenPrefix: token.tokenPrefix,
            scopes: token.scopes,
            expiresAt: token.expiresAt,
            isActive: token.revokedAt === null,
            lastUsedAt: token.lastUsedAt,
            createdAt: token.createdAt,
        };
    }
    async update(user, id, dto) {
        const token = await this.apiTokensService.update(id, user.id, dto);
        return {
            id: token.id,
            name: token.name,
            tokenPrefix: token.tokenPrefix,
            scopes: token.scopes,
            expiresAt: token.expiresAt,
            isActive: token.revokedAt === null,
            lastUsedAt: token.lastUsedAt,
            createdAt: token.createdAt,
        };
    }
    async delete(user, id) {
        await this.apiTokensService.delete(id, user.id);
    }
    async revokeAll(user) {
        return { revoked: await this.apiTokensService.revokeAll(user.id) };
    }
    async revoke(user, id) {
        await this.apiTokensService.revoke(id, user.id);
        return { message: 'Token revoked successfully' };
    }
};
exports.ApiTokensController = ApiTokensController;
__decorate([
    (0, common_1.Post)(),
    (0, swagger_1.ApiOperation)({ summary: 'Create a new API token' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Token created successfully' }),
    (0, swagger_1.ApiResponse)({ status: 401, description: 'Unauthorized' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [entities_1.User,
        api_token_dto_1.CreateApiTokenDto]),
    __metadata("design:returntype", Promise)
], ApiTokensController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'List all API tokens for current user' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Tokens retrieved successfully' }),
    (0, swagger_1.ApiResponse)({ status: 401, description: 'Unauthorized' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [entities_1.User]),
    __metadata("design:returntype", Promise)
], ApiTokensController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('stats'),
    (0, swagger_1.ApiOperation)({ summary: 'Get API token statistics' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Stats retrieved successfully' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [entities_1.User]),
    __metadata("design:returntype", Promise)
], ApiTokensController.prototype, "getStats", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Get a specific API token' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Token retrieved successfully' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Token not found' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [entities_1.User, String]),
    __metadata("design:returntype", Promise)
], ApiTokensController.prototype, "findOne", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Update an API token' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Token updated successfully' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Token not found' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [entities_1.User, String, api_token_dto_1.UpdateApiTokenDto]),
    __metadata("design:returntype", Promise)
], ApiTokensController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, common_1.HttpCode)(common_1.HttpStatus.NO_CONTENT),
    (0, swagger_1.ApiOperation)({ summary: 'Delete an API token' }),
    (0, swagger_1.ApiResponse)({ status: 204, description: 'Token deleted successfully' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Token not found' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [entities_1.User, String]),
    __metadata("design:returntype", Promise)
], ApiTokensController.prototype, "delete", null);
__decorate([
    (0, common_1.Post)('revoke-all'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({ summary: 'Revoke all active API tokens' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Tokens revoked' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [entities_1.User]),
    __metadata("design:returntype", Promise)
], ApiTokensController.prototype, "revokeAll", null);
__decorate([
    (0, common_1.Post)(':id/revoke'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({ summary: 'Revoke an API token' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Token revoked successfully' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Token not found' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [entities_1.User, String]),
    __metadata("design:returntype", Promise)
], ApiTokensController.prototype, "revoke", null);
exports.ApiTokensController = ApiTokensController = __decorate([
    (0, swagger_1.ApiTags)('API Tokens'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('api-tokens'),
    __metadata("design:paramtypes", [api_tokens_service_1.ApiTokensService])
], ApiTokensController);
