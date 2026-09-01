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
exports.UsageTracking = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const transformers_1 = require("../common/transformers");
const user_entity_1 = require("./user.entity");
let UsageTracking = class UsageTracking extends base_entity_1.BaseEntity {
};
exports.UsageTracking = UsageTracking;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], UsageTracking.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], UsageTracking.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'smallint', name: 'period_year' }),
    __metadata("design:type", Number)
], UsageTracking.prototype, "periodYear", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'smallint', name: 'period_month' }),
    __metadata("design:type", Number)
], UsageTracking.prototype, "periodMonth", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'transactions_count' }),
    __metadata("design:type", Number)
], UsageTracking.prototype, "transactionsCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'accounts_count' }),
    __metadata("design:type", Number)
], UsageTracking.prototype, "accountsCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'budgets_count' }),
    __metadata("design:type", Number)
], UsageTracking.prototype, "budgetsCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'groups_count' }),
    __metadata("design:type", Number)
], UsageTracking.prototype, "groupsCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'investments_count' }),
    __metadata("design:type", Number)
], UsageTracking.prototype, "investmentsCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'reports_count' }),
    __metadata("design:type", Number)
], UsageTracking.prototype, "reportsCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'api_calls_count' }),
    __metadata("design:type", Number)
], UsageTracking.prototype, "apiCallsCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'exports_count' }),
    __metadata("design:type", Number)
], UsageTracking.prototype, "exportsCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'imports_count' }),
    __metadata("design:type", Number)
], UsageTracking.prototype, "importsCount", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'bigint',
        default: 0,
        name: 'storage_used_bytes',
        transformer: transformers_1.numericTransformer,
    }),
    __metadata("design:type", Number)
], UsageTracking.prototype, "storageUsedBytes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'ai_assistant_calls' }),
    __metadata("design:type", Number)
], UsageTracking.prototype, "aiAssistantCalls", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'advanced_analytics_views' }),
    __metadata("design:type", Number)
], UsageTracking.prototype, "advancedAnalyticsViews", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'insights_generated' }),
    __metadata("design:type", Number)
], UsageTracking.prototype, "insightsGenerated", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true, name: 'last_updated_per_resource' }),
    __metadata("design:type", Object)
], UsageTracking.prototype, "lastUpdatedPerResource", void 0);
exports.UsageTracking = UsageTracking = __decorate([
    (0, typeorm_1.Entity)({ name: 'usage_tracking' }),
    (0, typeorm_1.Unique)('uq_usage_tracking__user_id_period_year_period_month', [
        'userId',
        'periodYear',
        'periodMonth',
    ]),
    (0, typeorm_1.Index)(['periodYear', 'periodMonth']),
    (0, typeorm_1.Check)(`"period_month" BETWEEN 1 AND 12`),
    (0, typeorm_1.Check)(`"period_year" BETWEEN 2000 AND 2200`)
], UsageTracking);
//# sourceMappingURL=usage-tracking.entity.js.map