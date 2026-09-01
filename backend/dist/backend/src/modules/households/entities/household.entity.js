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
exports.Household = void 0;
const typeorm_1 = require("typeorm");
const user_entity_1 = require("../../auth/entities/user.entity");
const household_membership_entity_1 = require("./household-membership.entity");
const household_account_entity_1 = require("./household-account.entity");
let Household = class Household {
};
exports.Household = Household;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], Household.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 100 }),
    __metadata("design:type", String)
], Household.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], Household.prototype, "createdBy", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'RESTRICT' }),
    (0, typeorm_1.JoinColumn)({ name: 'createdBy' }),
    __metadata("design:type", user_entity_1.User)
], Household.prototype, "owner", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 3, default: 'USD' }),
    __metadata("design:type", String)
], Household.prototype, "currency", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 50, default: 'UTC' }),
    __metadata("design:type", String)
], Household.prototype, "timezone", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: ['all', 'admins_only', 'owner_only'],
        default: 'all',
    }),
    __metadata("design:type", String)
], Household.prototype, "defaultTransactionVisibility", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], Household.prototype, "allowMemberHiding", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 10 }),
    __metadata("design:type", Number)
], Household.prototype, "maxMembers", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', default: {} }),
    __metadata("design:type", Object)
], Household.prototype, "metadata", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 1 }),
    __metadata("design:type", Number)
], Household.prototype, "version", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], Household.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], Household.prototype, "updatedAt", void 0);
__decorate([
    (0, typeorm_1.DeleteDateColumn)(),
    __metadata("design:type", Date)
], Household.prototype, "deletedAt", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => household_membership_entity_1.HouseholdMembership, (membership) => membership.household),
    __metadata("design:type", Array)
], Household.prototype, "memberships", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => household_account_entity_1.HouseholdAccount, (account) => account.household),
    __metadata("design:type", Array)
], Household.prototype, "accounts", void 0);
exports.Household = Household = __decorate([
    (0, typeorm_1.Entity)('households'),
    (0, typeorm_1.Index)(['createdBy']),
    (0, typeorm_1.Index)(['deletedAt']),
    (0, typeorm_1.Check)(`"maxMembers" > 0 AND "maxMembers" <= 50`)
], Household);
//# sourceMappingURL=household.entity.js.map