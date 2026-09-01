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
exports.TransactionPrivacyRule = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const enums_1 = require("./enums");
const household_entity_1 = require("./household.entity");
const user_entity_1 = require("./user.entity");
let TransactionPrivacyRule = class TransactionPrivacyRule extends base_entity_1.BaseEntity {
};
exports.TransactionPrivacyRule = TransactionPrivacyRule;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'household_id' }),
    __metadata("design:type", String)
], TransactionPrivacyRule.prototype, "householdId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => household_entity_1.Household, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'household_id' }),
    __metadata("design:type", household_entity_1.Household)
], TransactionPrivacyRule.prototype, "household", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], TransactionPrivacyRule.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], TransactionPrivacyRule.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.PrivacyRuleKind, enumName: 'privacy_rule_kind' }),
    __metadata("design:type", String)
], TransactionPrivacyRule.prototype, "kind", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', default: () => "'{}'::jsonb" }),
    __metadata("design:type", Object)
], TransactionPrivacyRule.prototype, "condition", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', array: true, default: () => "'{}'::uuid[]", name: 'hidden_from' }),
    __metadata("design:type", Array)
], TransactionPrivacyRule.prototype, "hiddenFrom", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], TransactionPrivacyRule.prototype, "priority", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'is_active' }),
    __metadata("design:type", Boolean)
], TransactionPrivacyRule.prototype, "isActive", void 0);
exports.TransactionPrivacyRule = TransactionPrivacyRule = __decorate([
    (0, typeorm_1.Entity)({ name: 'transaction_privacy_rules' }),
    (0, typeorm_1.Index)(['householdId', 'userId', 'isActive']),
    (0, typeorm_1.Index)('ix_transaction_privacy_rules__hidden_from_gin', { synchronize: false })
], TransactionPrivacyRule);
//# sourceMappingURL=transaction-privacy-rule.entity.js.map