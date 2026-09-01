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
exports.HouseholdMembership = exports.MembershipStatus = exports.HouseholdRole = void 0;
const typeorm_1 = require("typeorm");
const household_entity_1 = require("./household.entity");
const user_entity_1 = require("../../auth/entities/user.entity");
var HouseholdRole;
(function (HouseholdRole) {
    HouseholdRole["OWNER"] = "OWNER";
    HouseholdRole["CO_ADMIN"] = "CO_ADMIN";
    HouseholdRole["ADULT_MEMBER"] = "ADULT_MEMBER";
    HouseholdRole["DEPENDENT"] = "DEPENDENT";
    HouseholdRole["GUEST"] = "GUEST";
})(HouseholdRole || (exports.HouseholdRole = HouseholdRole = {}));
var MembershipStatus;
(function (MembershipStatus) {
    MembershipStatus["ACTIVE"] = "ACTIVE";
    MembershipStatus["SUSPENDED"] = "SUSPENDED";
    MembershipStatus["LEFT"] = "LEFT";
})(MembershipStatus || (exports.MembershipStatus = MembershipStatus = {}));
let HouseholdMembership = class HouseholdMembership {
};
exports.HouseholdMembership = HouseholdMembership;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], HouseholdMembership.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], HouseholdMembership.prototype, "householdId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => household_entity_1.Household, (household) => household.memberships, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'householdId' }),
    __metadata("design:type", household_entity_1.Household)
], HouseholdMembership.prototype, "household", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], HouseholdMembership.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'userId' }),
    __metadata("design:type", user_entity_1.User)
], HouseholdMembership.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: HouseholdRole }),
    __metadata("design:type", String)
], HouseholdMembership.prototype, "role", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: MembershipStatus, default: 'ACTIVE' }),
    __metadata("design:type", String)
], HouseholdMembership.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], HouseholdMembership.prototype, "joinedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true }),
    __metadata("design:type", String)
], HouseholdMembership.prototype, "invitedBy", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'invitedBy' }),
    __metadata("design:type", user_entity_1.User)
], HouseholdMembership.prototype, "inviter", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], HouseholdMembership.prototype, "leftAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], HouseholdMembership.prototype, "suspendedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true }),
    __metadata("design:type", String)
], HouseholdMembership.prototype, "suspendedBy", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], HouseholdMembership.prototype, "suspendedReason", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], HouseholdMembership.prototype, "guestExpiresAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], HouseholdMembership.prototype, "guestAccessScope", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', default: [] }),
    __metadata("design:type", Array)
], HouseholdMembership.prototype, "customPermissions", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 100, nullable: true }),
    __metadata("design:type", String)
], HouseholdMembership.prototype, "displayName", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 7, nullable: true }),
    __metadata("design:type", String)
], HouseholdMembership.prototype, "avatarColor", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 1 }),
    __metadata("design:type", Number)
], HouseholdMembership.prototype, "version", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], HouseholdMembership.prototype, "updatedAt", void 0);
exports.HouseholdMembership = HouseholdMembership = __decorate([
    (0, typeorm_1.Entity)('household_memberships'),
    (0, typeorm_1.Unique)(['householdId', 'userId']),
    (0, typeorm_1.Index)(['householdId', 'status']),
    (0, typeorm_1.Index)(['userId', 'status']),
    (0, typeorm_1.Index)(['role']),
    (0, typeorm_1.Check)(`NOT ("role" = 'GUEST' AND "guestExpiresAt" IS NULL)`)
], HouseholdMembership);
//# sourceMappingURL=household-membership.entity.js.map