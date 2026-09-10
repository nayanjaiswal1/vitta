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
exports.McpAuthCode = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const user_entity_1 = require("./user.entity");
let McpAuthCode = class McpAuthCode extends base_entity_1.BaseEntity {
};
exports.McpAuthCode = McpAuthCode;
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, name: 'code_hash' }),
    __metadata("design:type", String)
], McpAuthCode.prototype, "codeHash", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, name: 'client_id' }),
    __metadata("design:type", String)
], McpAuthCode.prototype, "clientId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], McpAuthCode.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], McpAuthCode.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', name: 'redirect_uri' }),
    __metadata("design:type", String)
], McpAuthCode.prototype, "redirectUri", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 128, name: 'code_challenge' }),
    __metadata("design:type", String)
], McpAuthCode.prototype, "codeChallenge", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', array: true, default: () => "'{}'::text[]" }),
    __metadata("design:type", Array)
], McpAuthCode.prototype, "scopes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', name: 'expires_at' }),
    __metadata("design:type", Date)
], McpAuthCode.prototype, "expiresAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'used_at' }),
    __metadata("design:type", Date)
], McpAuthCode.prototype, "usedAt", void 0);
exports.McpAuthCode = McpAuthCode = __decorate([
    (0, typeorm_1.Entity)({ name: 'mcp_auth_codes' }),
    (0, typeorm_1.Unique)(['codeHash']),
    (0, typeorm_1.Index)(['expiresAt'])
], McpAuthCode);
//# sourceMappingURL=mcp-auth-code.entity.js.map