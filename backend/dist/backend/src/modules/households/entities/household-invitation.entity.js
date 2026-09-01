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
exports.HouseholdInvitation = exports.InvitationStatus = void 0;
const typeorm_1 = require("typeorm");
const household_entity_1 = require("./household.entity");
const user_entity_1 = require("../../auth/entities/user.entity");
const household_membership_entity_1 = require("./household-membership.entity");
var InvitationStatus;
(function (InvitationStatus) {
    InvitationStatus["PENDING"] = "PENDING";
    InvitationStatus["ACCEPTED"] = "ACCEPTED";
    InvitationStatus["REVOKED"] = "REVOKED";
    InvitationStatus["EXPIRED"] = "EXPIRED";
})(InvitationStatus || (exports.InvitationStatus = InvitationStatus = {}));
let HouseholdInvitation = class HouseholdInvitation {
};
exports.HouseholdInvitation = HouseholdInvitation;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], HouseholdInvitation.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], HouseholdInvitation.prototype, "householdId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => household_entity_1.Household, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'householdId' }),
    __metadata("design:type", household_entity_1.Household)
], HouseholdInvitation.prototype, "household", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], HouseholdInvitation.prototype, "invitedBy", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User),
    (0, typeorm_1.JoinColumn)({ name: 'invitedBy' }),
    __metadata("design:type", user_entity_1.User)
], HouseholdInvitation.prototype, "inviter", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255 }),
    __metadata("design:type", String)
], HouseholdInvitation.prototype, "email", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true }),
    __metadata("design:type", String)
], HouseholdInvitation.prototype, "recipientId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'recipientId' }),
    __metadata("design:type", user_entity_1.User)
], HouseholdInvitation.prototype, "recipient", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: household_membership_entity_1.HouseholdRole }),
    __metadata("design:type", String)
], HouseholdInvitation.prototype, "role", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], HouseholdInvitation.prototype, "message", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64 }),
    __metadata("design:type", String)
], HouseholdInvitation.prototype, "token", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: InvitationStatus, default: 'PENDING' }),
    __metadata("design:type", String)
], HouseholdInvitation.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], HouseholdInvitation.prototype, "acceptedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], HouseholdInvitation.prototype, "revokedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true }),
    __metadata("design:type", String)
], HouseholdInvitation.prototype, "revokedBy", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], HouseholdInvitation.prototype, "expiresAt", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], HouseholdInvitation.prototype, "createdAt", void 0);
exports.HouseholdInvitation = HouseholdInvitation = __decorate([
    (0, typeorm_1.Entity)('household_invitations'),
    (0, typeorm_1.Unique)(['token']),
    (0, typeorm_1.Index)(['householdId', 'email', 'status']),
    (0, typeorm_1.Index)(['expiresAt']),
    (0, typeorm_1.Index)(['status'])
], HouseholdInvitation);
//# sourceMappingURL=household-invitation.entity.js.map