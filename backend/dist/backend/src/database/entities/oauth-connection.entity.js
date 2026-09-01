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
Object.defineProperty(exports, "__esModule", { value: true });
exports.OAuthConnection = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const transformers_1 = require("../common/transformers");
const enums_1 = require("./enums");
const user_entity_1 = require("./user.entity");
let OAuthConnection = class OAuthConnection extends base_entity_1.BaseEntity {
};
exports.OAuthConnection = OAuthConnection;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], OAuthConnection.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], OAuthConnection.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.OAuthProvider, enumName: 'oauth_provider' }),
    __metadata("design:type", String)
], OAuthConnection.prototype, "provider", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'citext' }),
    __metadata("design:type", String)
], OAuthConnection.prototype, "email", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 128, nullable: true, name: 'provider_account_id' }),
    __metadata("design:type", String)
], OAuthConnection.prototype, "providerAccountId", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        nullable: true,
        name: 'access_token_encrypted',
        transformer: transformers_1.encryptedTransformer,
    }),
    __metadata("design:type", String)
], OAuthConnection.prototype, "accessToken", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        nullable: true,
        name: 'refresh_token_encrypted',
        transformer: transformers_1.encryptedTransformer,
    }),
    __metadata("design:type", String)
], OAuthConnection.prototype, "refreshToken", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'token_expires_at' }),
    __metadata("design:type", Date)
], OAuthConnection.prototype, "tokenExpiresAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', array: true, default: () => "'{}'::text[]", name: 'scopes' }),
    __metadata("design:type", Array)
], OAuthConnection.prototype, "scopes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'is_active' }),
    __metadata("design:type", Boolean)
], OAuthConnection.prototype, "isActive", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'last_synced_at' }),
    __metadata("design:type", Date)
], OAuthConnection.prototype, "lastSyncedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], OAuthConnection.prototype, "metadata", void 0);
exports.OAuthConnection = OAuthConnection = __decorate([
    (0, typeorm_1.Entity)({ name: 'oauth_connections' }),
    (0, typeorm_1.Unique)(['userId', 'provider']),
    (0, typeorm_1.Index)(['providerAccountId', 'provider'])
], OAuthConnection);
//# sourceMappingURL=oauth-connection.entity.js.map