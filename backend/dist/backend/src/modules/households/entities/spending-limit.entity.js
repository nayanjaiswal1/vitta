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
exports.SpendingLimit = exports.LimitType = exports.LimitPeriod = void 0;
const typeorm_1 = require("typeorm");
const household_entity_1 = require("./household.entity");
const user_entity_1 = require("../../auth/entities/user.entity");
const category_entity_1 = require("../../../database/entities/category.entity");
const account_entity_1 = require("../../accounts/entities/account.entity");
var LimitPeriod;
(function (LimitPeriod) {
    LimitPeriod["DAILY"] = "DAILY";
    LimitPeriod["WEEKLY"] = "WEEKLY";
    LimitPeriod["MONTHLY"] = "MONTHLY";
    LimitPeriod["CUSTOM"] = "CUSTOM";
})(LimitPeriod || (exports.LimitPeriod = LimitPeriod = {}));
var LimitType;
(function (LimitType) {
    LimitType["HARD"] = "HARD";
    LimitType["SOFT"] = "SOFT";
    LimitType["ALERT_ONLY"] = "ALERT_ONLY";
})(LimitType || (exports.LimitType = LimitType = {}));
let SpendingLimit = class SpendingLimit {
};
exports.SpendingLimit = SpendingLimit;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], SpendingLimit.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], SpendingLimit.prototype, "householdId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => household_entity_1.Household, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'householdId' }),
    __metadata("design:type", household_entity_1.Household)
], SpendingLimit.prototype, "household", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true }),
    __metadata("design:type", String)
], SpendingLimit.prototype, "memberId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'memberId' }),
    __metadata("design:type", user_entity_1.User)
], SpendingLimit.prototype, "member", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true }),
    __metadata("design:type", String)
], SpendingLimit.prototype, "categoryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => category_entity_1.Category, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'categoryId' }),
    __metadata("design:type", category_entity_1.Category)
], SpendingLimit.prototype, "category", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true }),
    __metadata("design:type", String)
], SpendingLimit.prototype, "accountId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => account_entity_1.Account, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'accountId' }),
    __metadata("design:type", account_entity_1.Account)
], SpendingLimit.prototype, "account", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 15, scale: 2 }),
    __metadata("design:type", Number)
], SpendingLimit.prototype, "amount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: LimitPeriod }),
    __metadata("design:type", String)
], SpendingLimit.prototype, "period", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Number)
], SpendingLimit.prototype, "resetDay", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: LimitType }),
    __metadata("design:type", String)
], SpendingLimit.prototype, "type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', array: true, default: [50, 80, 100] }),
    __metadata("design:type", Array)
], SpendingLimit.prototype, "notifyAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], SpendingLimit.prototype, "isActive", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], SpendingLimit.prototype, "startDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], SpendingLimit.prototype, "endDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], SpendingLimit.prototype, "createdBy", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User),
    (0, typeorm_1.JoinColumn)({ name: 'createdBy' }),
    __metadata("design:type", user_entity_1.User)
], SpendingLimit.prototype, "creator", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], SpendingLimit.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], SpendingLimit.prototype, "updatedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 1 }),
    __metadata("design:type", Number)
], SpendingLimit.prototype, "version", void 0);
exports.SpendingLimit = SpendingLimit = __decorate([
    (0, typeorm_1.Entity)('spending_limits'),
    (0, typeorm_1.Index)(['householdId', 'memberId', 'period', 'isActive']),
    (0, typeorm_1.Index)(['householdId', 'isActive']),
    (0, typeorm_1.Check)(`"amount" > 0`),
    (0, typeorm_1.Check)(`("period" = 'CUSTOM' AND "startDate" IS NOT NULL AND "endDate" IS NOT NULL) OR "period" != 'CUSTOM'`)
], SpendingLimit);
//# sourceMappingURL=spending-limit.entity.js.map