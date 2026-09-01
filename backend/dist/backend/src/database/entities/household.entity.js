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
const base_entity_1 = require("../common/base.entity");
const household_member_entity_1 = require("./household-member.entity");
const user_entity_1 = require("./user.entity");
let Household = class Household extends base_entity_1.SoftDeletableEntity {
};
exports.Household = Household;
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120 }),
    __metadata("design:type", String)
], Household.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], Household.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 3, default: 'USD' }),
    __metadata("design:type", String)
], Household.prototype, "currency", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 50, default: 'UTC' }),
    __metadata("design:type", String)
], Household.prototype, "timezone", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'smallint', default: 10, name: 'max_members' }),
    __metadata("design:type", Number)
], Household.prototype, "maxMembers", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'is_active' }),
    __metadata("design:type", Boolean)
], Household.prototype, "isActive", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'owner_user_id' }),
    __metadata("design:type", String)
], Household.prototype, "ownerUserId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'RESTRICT' }),
    (0, typeorm_1.JoinColumn)({ name: 'owner_user_id' }),
    __metadata("design:type", user_entity_1.User)
], Household.prototype, "ownerUser", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => household_member_entity_1.HouseholdMember, (m) => m.household),
    __metadata("design:type", Array)
], Household.prototype, "members", void 0);
exports.Household = Household = __decorate([
    (0, typeorm_1.Entity)({ name: 'households' }),
    (0, typeorm_1.Index)(['ownerUserId']),
    (0, typeorm_1.Check)(`"max_members" BETWEEN 1 AND 50`),
    (0, typeorm_1.Check)(`"currency" = upper("currency") AND length("currency") = 3`)
], Household);
//# sourceMappingURL=household.entity.js.map