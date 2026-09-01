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
exports.FeatureFlag = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const tier_feature_access_entity_1 = require("./tier-feature-access.entity");
const user_feature_override_entity_1 = require("./user-feature-override.entity");
let FeatureFlag = class FeatureFlag extends base_entity_1.BaseEntity {
};
exports.FeatureFlag = FeatureFlag;
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 80 }),
    __metadata("design:type", String)
], FeatureFlag.prototype, "key", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120 }),
    __metadata("design:type", String)
], FeatureFlag.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], FeatureFlag.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 60, nullable: true }),
    __metadata("design:type", String)
], FeatureFlag.prototype, "category", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'is_active' }),
    __metadata("design:type", Boolean)
], FeatureFlag.prototype, "isActive", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'is_system' }),
    __metadata("design:type", Boolean)
], FeatureFlag.prototype, "isSystem", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], FeatureFlag.prototype, "metadata", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => tier_feature_access_entity_1.TierFeatureAccess, (a) => a.featureFlag),
    __metadata("design:type", Array)
], FeatureFlag.prototype, "tierAccess", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => user_feature_override_entity_1.UserFeatureOverride, (o) => o.featureFlag),
    __metadata("design:type", Array)
], FeatureFlag.prototype, "userOverrides", void 0);
exports.FeatureFlag = FeatureFlag = __decorate([
    (0, typeorm_1.Entity)({ name: 'feature_flags' }),
    (0, typeorm_1.Index)(['key'], { unique: true }),
    (0, typeorm_1.Index)(['category'])
], FeatureFlag);
//# sourceMappingURL=feature-flag.entity.js.map