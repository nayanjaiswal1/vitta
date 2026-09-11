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
exports.Budget = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const account_entity_1 = require("./account.entity");
const category_entity_1 = require("./category.entity");
const enums_1 = require("./enums");
const ledger_group_entity_1 = require("./ledger-group.entity");
const tag_entity_1 = require("./tag.entity");
const user_entity_1 = require("./user.entity");
let Budget = class Budget extends base_entity_1.SoftDeletableEntity {
};
exports.Budget = Budget;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], Budget.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], Budget.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120 }),
    __metadata("design:type", String)
], Budget.prototype, "name", void 0);
__decorate([
    (0, money_1.MoneyColumn)(),
    __metadata("design:type", Number)
], Budget.prototype, "amount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 3, default: 'USD' }),
    __metadata("design:type", String)
], Budget.prototype, "currency", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.RecurrencePeriod, enumName: 'recurrence_period' }),
    __metadata("design:type", String)
], Budget.prototype, "period", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.BudgetScope, enumName: 'budget_scope' }),
    __metadata("design:type", String)
], Budget.prototype, "scope", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', name: 'start_date' }),
    __metadata("design:type", Date)
], Budget.prototype, "startDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true, name: 'end_date' }),
    __metadata("design:type", Date)
], Budget.prototype, "endDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'category_id' }),
    __metadata("design:type", String)
], Budget.prototype, "categoryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => category_entity_1.Category, { onDelete: 'CASCADE', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'category_id' }),
    __metadata("design:type", category_entity_1.Category)
], Budget.prototype, "category", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'tag_id' }),
    __metadata("design:type", String)
], Budget.prototype, "tagId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => tag_entity_1.Tag, { onDelete: 'CASCADE', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'tag_id' }),
    __metadata("design:type", tag_entity_1.Tag)
], Budget.prototype, "tag", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'account_id' }),
    __metadata("design:type", String)
], Budget.prototype, "accountId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => account_entity_1.Account, { onDelete: 'CASCADE', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'account_id' }),
    __metadata("design:type", account_entity_1.Account)
], Budget.prototype, "account", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'ledger_group_id' }),
    __metadata("design:type", String)
], Budget.prototype, "ledgerGroupId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => ledger_group_entity_1.LedgerGroup, { onDelete: 'CASCADE', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'ledger_group_id' }),
    __metadata("design:type", ledger_group_entity_1.LedgerGroup)
], Budget.prototype, "ledgerGroup", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'is_active' }),
    __metadata("design:type", Boolean)
], Budget.prototype, "isActive", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'alert_enabled' }),
    __metadata("design:type", Boolean)
], Budget.prototype, "alertEnabled", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'smallint', default: 80, name: 'alert_threshold_percent' }),
    __metadata("design:type", Number)
], Budget.prototype, "alertThresholdPercent", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'ai_generated' }),
    __metadata("design:type", Boolean)
], Budget.prototype, "aiGenerated", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'auto_rollover' }),
    __metadata("design:type", Boolean)
], Budget.prototype, "autoRollover", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], Budget.prototype, "notes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true, name: 'idempotency_key' }),
    __metadata("design:type", String)
], Budget.prototype, "idempotencyKey", void 0);
exports.Budget = Budget = __decorate([
    (0, typeorm_1.Entity)({ name: 'budgets' }),
    (0, typeorm_1.Index)(['userId', 'isActive', 'startDate']),
    (0, typeorm_1.Index)(['userId', 'idempotencyKey'], { unique: true, where: '"idempotency_key" IS NOT NULL' }),
    (0, typeorm_1.Check)(`"amount" >= 0`),
    (0, typeorm_1.Check)(`"alert_threshold_percent" BETWEEN 0 AND 200`),
    (0, typeorm_1.Check)(`"end_date" IS NULL OR "end_date" >= "start_date"`),
    (0, typeorm_1.Check)(`("scope" = 'category' AND "category_id" IS NOT NULL) OR
   ("scope" = 'tag' AND "tag_id" IS NOT NULL) OR
   ("scope" = 'account' AND "account_id" IS NOT NULL) OR
   ("scope" = 'group' AND "ledger_group_id" IS NOT NULL) OR
   ("scope" = 'overall' AND "category_id" IS NULL AND "tag_id" IS NULL AND "account_id" IS NULL AND "ledger_group_id" IS NULL)`)
], Budget);
//# sourceMappingURL=budget.entity.js.map