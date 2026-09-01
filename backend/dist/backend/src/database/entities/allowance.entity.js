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
exports.Allowance = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const account_entity_1 = require("./account.entity");
const enums_1 = require("./enums");
const household_entity_1 = require("./household.entity");
const user_entity_1 = require("./user.entity");
let Allowance = class Allowance extends base_entity_1.SoftDeletableEntity {
};
exports.Allowance = Allowance;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'household_id' }),
    __metadata("design:type", String)
], Allowance.prototype, "householdId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => household_entity_1.Household, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'household_id' }),
    __metadata("design:type", household_entity_1.Household)
], Allowance.prototype, "household", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'member_user_id' }),
    __metadata("design:type", String)
], Allowance.prototype, "memberUserId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'member_user_id' }),
    __metadata("design:type", user_entity_1.User)
], Allowance.prototype, "memberUser", void 0);
__decorate([
    (0, money_1.MoneyColumn)(),
    __metadata("design:type", Number)
], Allowance.prototype, "amount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 3, default: 'USD' }),
    __metadata("design:type", String)
], Allowance.prototype, "currency", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.AllowanceFrequency, enumName: 'allowance_frequency' }),
    __metadata("design:type", String)
], Allowance.prototype, "frequency", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', name: 'next_payment_date' }),
    __metadata("design:type", Date)
], Allowance.prototype, "nextPaymentDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true, name: 'last_payment_date' }),
    __metadata("design:type", Date)
], Allowance.prototype, "lastPaymentDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'is_active' }),
    __metadata("design:type", Boolean)
], Allowance.prototype, "isActive", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', name: 'start_date' }),
    __metadata("design:type", Date)
], Allowance.prototype, "startDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true, name: 'end_date' }),
    __metadata("design:type", Date)
], Allowance.prototype, "endDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'payout_account_id' }),
    __metadata("design:type", String)
], Allowance.prototype, "payoutAccountId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => account_entity_1.Account, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'payout_account_id' }),
    __metadata("design:type", account_entity_1.Account)
], Allowance.prototype, "payoutAccount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'auto_create' }),
    __metadata("design:type", Boolean)
], Allowance.prototype, "autoCreate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], Allowance.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'created_by_user_id' }),
    __metadata("design:type", String)
], Allowance.prototype, "createdByUserId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'created_by_user_id' }),
    __metadata("design:type", user_entity_1.User)
], Allowance.prototype, "createdByUser", void 0);
exports.Allowance = Allowance = __decorate([
    (0, typeorm_1.Entity)({ name: 'allowances' }),
    (0, typeorm_1.Index)(['householdId', 'isActive']),
    (0, typeorm_1.Index)(['memberUserId', 'isActive']),
    (0, typeorm_1.Index)(['nextPaymentDate']),
    (0, typeorm_1.Check)(`"amount" > 0`)
], Allowance);
//# sourceMappingURL=allowance.entity.js.map