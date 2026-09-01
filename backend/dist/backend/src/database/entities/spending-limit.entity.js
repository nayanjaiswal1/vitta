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
exports.SpendingLimit = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const account_entity_1 = require("./account.entity");
const category_entity_1 = require("./category.entity");
const enums_1 = require("./enums");
const household_entity_1 = require("./household.entity");
const user_entity_1 = require("./user.entity");
let SpendingLimit = class SpendingLimit extends base_entity_1.VersionedSoftDeletableEntity {
};
exports.SpendingLimit = SpendingLimit;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'household_id' }),
    __metadata("design:type", String)
], SpendingLimit.prototype, "householdId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => household_entity_1.Household, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'household_id' }),
    __metadata("design:type", household_entity_1.Household)
], SpendingLimit.prototype, "household", void 0);
__decorate([
    (0, money_1.MoneyColumn)(),
    __metadata("design:type", Number)
], SpendingLimit.prototype, "amount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 3, default: 'USD' }),
    __metadata("design:type", String)
], SpendingLimit.prototype, "currency", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.SpendingLimitPeriod, enumName: 'spending_limit_period' }),
    __metadata("design:type", String)
], SpendingLimit.prototype, "period", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.SpendingLimitKind,
        default: enums_1.SpendingLimitKind.SOFT,
        enumName: 'spending_limit_kind',
    }),
    __metadata("design:type", String)
], SpendingLimit.prototype, "kind", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'smallint', nullable: true, name: 'reset_day' }),
    __metadata("design:type", Number)
], SpendingLimit.prototype, "resetDay", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'smallint',
        array: true,
        default: () => "'{50,80,100}'::smallint[]",
        name: 'notify_at_percents',
    }),
    __metadata("design:type", Array)
], SpendingLimit.prototype, "notifyAtPercents", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'created_by_user_id' }),
    __metadata("design:type", String)
], SpendingLimit.prototype, "createdByUserId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'created_by_user_id' }),
    __metadata("design:type", user_entity_1.User)
], SpendingLimit.prototype, "createdByUser", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'category_id' }),
    __metadata("design:type", String)
], SpendingLimit.prototype, "categoryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => category_entity_1.Category, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'category_id' }),
    __metadata("design:type", category_entity_1.Category)
], SpendingLimit.prototype, "category", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'account_id' }),
    __metadata("design:type", String)
], SpendingLimit.prototype, "accountId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => account_entity_1.Account, { onDelete: 'CASCADE', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'account_id' }),
    __metadata("design:type", account_entity_1.Account)
], SpendingLimit.prototype, "account", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'member_user_id' }),
    __metadata("design:type", String)
], SpendingLimit.prototype, "memberUserId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'member_user_id' }),
    __metadata("design:type", user_entity_1.User)
], SpendingLimit.prototype, "memberUser", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', name: 'start_date' }),
    __metadata("design:type", Date)
], SpendingLimit.prototype, "startDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true, name: 'end_date' }),
    __metadata("design:type", Date)
], SpendingLimit.prototype, "endDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'is_active' }),
    __metadata("design:type", Boolean)
], SpendingLimit.prototype, "isActive", void 0);
exports.SpendingLimit = SpendingLimit = __decorate([
    (0, typeorm_1.Entity)({ name: 'spending_limits' }),
    (0, typeorm_1.Index)(['householdId', 'isActive']),
    (0, typeorm_1.Index)(['memberUserId', 'isActive']),
    (0, typeorm_1.Check)(`"amount" > 0`),
    (0, typeorm_1.Check)(`("period" <> 'custom') OR ("period" = 'custom' AND "start_date" IS NOT NULL AND "end_date" IS NOT NULL)`)
], SpendingLimit);
//# sourceMappingURL=spending-limit.entity.js.map