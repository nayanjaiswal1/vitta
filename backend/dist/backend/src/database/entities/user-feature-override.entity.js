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
exports.UserFeatureOverride = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const feature_flag_entity_1 = require("./feature-flag.entity");
const user_entity_1 = require("./user.entity");
let UserFeatureOverride = class UserFeatureOverride extends base_entity_1.BaseEntity {
};
exports.UserFeatureOverride = UserFeatureOverride;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], UserFeatureOverride.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], UserFeatureOverride.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'feature_flag_id' }),
    __metadata("design:type", String)
], UserFeatureOverride.prototype, "featureFlagId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => feature_flag_entity_1.FeatureFlag, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'feature_flag_id' }),
    __metadata("design:type", feature_flag_entity_1.FeatureFlag)
], UserFeatureOverride.prototype, "featureFlag", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', name: 'is_enabled' }),
    __metadata("design:type", Boolean)
], UserFeatureOverride.prototype, "isEnabled", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", String)
], UserFeatureOverride.prototype, "reason", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'granted_by_user_id' }),
    __metadata("design:type", String)
], UserFeatureOverride.prototype, "grantedByUserId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'granted_by_user_id' }),
    __metadata("design:type", user_entity_1.User)
], UserFeatureOverride.prototype, "grantedByUser", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'expires_at' }),
    __metadata("design:type", Date)
], UserFeatureOverride.prototype, "expiresAt", void 0);
exports.UserFeatureOverride = UserFeatureOverride = __decorate([
    (0, typeorm_1.Entity)({ name: 'user_feature_overrides' }),
    (0, typeorm_1.Unique)('uq_user_feature_overrides__user_id_feature_flag_id', ['userId', 'featureFlagId']),
    (0, typeorm_1.Index)(['userId']),
    (0, typeorm_1.Index)(['expiresAt'])
], UserFeatureOverride);
//# sourceMappingURL=user-feature-override.entity.js.map