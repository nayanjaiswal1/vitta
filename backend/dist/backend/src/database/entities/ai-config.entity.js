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
exports.AiConfig = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const transformers_1 = require("../common/transformers");
const enums_1 = require("./enums");
const user_entity_1 = require("./user.entity");
let AiConfig = class AiConfig extends base_entity_1.BaseEntity {
};
exports.AiConfig = AiConfig;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], AiConfig.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], AiConfig.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.AIProvider, enumName: 'ai_provider' }),
    __metadata("design:type", String)
], AiConfig.prototype, "provider", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        name: 'api_key_encrypted',
        transformer: transformers_1.encryptedTransformer,
    }),
    __metadata("design:type", String)
], AiConfig.prototype, "apiKey", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true, name: 'model_override' }),
    __metadata("design:type", String)
], AiConfig.prototype, "modelOverride", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 512, nullable: true, name: 'api_endpoint' }),
    __metadata("design:type", String)
], AiConfig.prototype, "apiEndpoint", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Number)
], AiConfig.prototype, "timeout", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true, name: 'model_parameters' }),
    __metadata("design:type", Object)
], AiConfig.prototype, "modelParameters", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        array: true,
        default: () => "'{}'::text[]",
        name: 'features',
    }),
    __metadata("design:type", Array)
], AiConfig.prototype, "features", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'is_active' }),
    __metadata("design:type", Boolean)
], AiConfig.prototype, "isActive", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true, name: 'error_message' }),
    __metadata("design:type", String)
], AiConfig.prototype, "errorMessage", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'last_used_at' }),
    __metadata("design:type", Date)
], AiConfig.prototype, "lastUsedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true, name: 'extra_config' }),
    __metadata("design:type", Object)
], AiConfig.prototype, "extraConfig", void 0);
exports.AiConfig = AiConfig = __decorate([
    (0, typeorm_1.Entity)({ name: 'ai_configs' }),
    (0, typeorm_1.Index)(['userId']),
    (0, typeorm_1.Unique)(['userId', 'provider'])
], AiConfig);
//# sourceMappingURL=ai-config.entity.js.map