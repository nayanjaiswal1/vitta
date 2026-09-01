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
exports.Allowance = exports.AllowanceFrequency = void 0;
const typeorm_1 = require("typeorm");
const household_entity_1 = require("./household.entity");
const user_entity_1 = require("../../auth/entities/user.entity");
const account_entity_1 = require("../../accounts/entities/account.entity");
var AllowanceFrequency;
(function (AllowanceFrequency) {
    AllowanceFrequency["DAILY"] = "DAILY";
    AllowanceFrequency["WEEKLY"] = "WEEKLY";
    AllowanceFrequency["BIWEEKLY"] = "BIWEEKLY";
    AllowanceFrequency["MONTHLY"] = "MONTHLY";
})(AllowanceFrequency || (exports.AllowanceFrequency = AllowanceFrequency = {}));
let Allowance = class Allowance {
};
exports.Allowance = Allowance;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], Allowance.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], Allowance.prototype, "householdId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => household_entity_1.Household, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'householdId' }),
    __metadata("design:type", household_entity_1.Household)
], Allowance.prototype, "household", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], Allowance.prototype, "memberId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User),
    (0, typeorm_1.JoinColumn)({ name: 'memberId' }),
    __metadata("design:type", user_entity_1.User)
], Allowance.prototype, "member", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 15, scale: 2 }),
    __metadata("design:type", Number)
], Allowance.prototype, "amount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: AllowanceFrequency }),
    __metadata("design:type", String)
], Allowance.prototype, "frequency", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], Allowance.prototype, "nextPaymentDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], Allowance.prototype, "lastPaymentDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], Allowance.prototype, "isActive", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], Allowance.prototype, "startDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], Allowance.prototype, "endDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true }),
    __metadata("design:type", String)
], Allowance.prototype, "payoutAccountId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => account_entity_1.Account, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'payoutAccountId' }),
    __metadata("design:type", account_entity_1.Account)
], Allowance.prototype, "payoutAccount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], Allowance.prototype, "autoCreate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], Allowance.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], Allowance.prototype, "createdBy", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User),
    (0, typeorm_1.JoinColumn)({ name: 'createdBy' }),
    __metadata("design:type", user_entity_1.User)
], Allowance.prototype, "creator", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], Allowance.prototype, "createdAt", void 0);
exports.Allowance = Allowance = __decorate([
    (0, typeorm_1.Entity)('allowances'),
    (0, typeorm_1.Index)(['householdId', 'isActive']),
    (0, typeorm_1.Index)(['nextPaymentDate']),
    (0, typeorm_1.Check)(`"amount" > 0`)
], Allowance);
//# sourceMappingURL=allowance.entity.js.map