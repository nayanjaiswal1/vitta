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
exports.TransactionPrivacyRule = exports.PrivacyRuleType = void 0;
const typeorm_1 = require("typeorm");
const household_entity_1 = require("./household.entity");
const transaction_entity_1 = require("../../../database/entities/transaction.entity");
const user_entity_1 = require("../../auth/entities/user.entity");
var PrivacyRuleType;
(function (PrivacyRuleType) {
    PrivacyRuleType["FULLY_HIDDEN"] = "FULLY_HIDDEN";
    PrivacyRuleType["MASKED_DETAILS"] = "MASKED_DETAILS";
    PrivacyRuleType["CATEGORY_ONLY"] = "CATEGORY_ONLY";
    PrivacyRuleType["TEMPORARY_HIDDEN"] = "TEMPORARY_HIDDEN";
})(PrivacyRuleType || (exports.PrivacyRuleType = PrivacyRuleType = {}));
let TransactionPrivacyRule = class TransactionPrivacyRule {
};
exports.TransactionPrivacyRule = TransactionPrivacyRule;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], TransactionPrivacyRule.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], TransactionPrivacyRule.prototype, "transactionId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => transaction_entity_1.Transaction, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'transactionId' }),
    __metadata("design:type", transaction_entity_1.Transaction)
], TransactionPrivacyRule.prototype, "transaction", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], TransactionPrivacyRule.prototype, "householdId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => household_entity_1.Household, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'householdId' }),
    __metadata("design:type", household_entity_1.Household)
], TransactionPrivacyRule.prototype, "household", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: PrivacyRuleType }),
    __metadata("design:type", String)
], TransactionPrivacyRule.prototype, "type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', array: true }),
    __metadata("design:type", Array)
], TransactionPrivacyRule.prototype, "hiddenFrom", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], TransactionPrivacyRule.prototype, "hideDetails", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], TransactionPrivacyRule.prototype, "maskingOptions", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], TransactionPrivacyRule.prototype, "createdBy", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User),
    (0, typeorm_1.JoinColumn)({ name: 'createdBy' }),
    __metadata("design:type", user_entity_1.User)
], TransactionPrivacyRule.prototype, "creator", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], TransactionPrivacyRule.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], TransactionPrivacyRule.prototype, "expiresAt", void 0);
exports.TransactionPrivacyRule = TransactionPrivacyRule = __decorate([
    (0, typeorm_1.Entity)('transaction_privacy_rules'),
    (0, typeorm_1.Index)(['transactionId']),
    (0, typeorm_1.Index)(['householdId']),
    (0, typeorm_1.Index)(['expiresAt']),
    (0, typeorm_1.Index)('idx_privacy_rules_hidden_from', { synchronize: false })
], TransactionPrivacyRule);
//# sourceMappingURL=transaction-privacy-rule.entity.js.map