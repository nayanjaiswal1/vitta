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
exports.HouseholdMember = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const enums_1 = require("./enums");
const household_entity_1 = require("./household.entity");
const user_entity_1 = require("./user.entity");
let HouseholdMember = class HouseholdMember extends base_entity_1.SoftDeletableEntity {
};
exports.HouseholdMember = HouseholdMember;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'household_id' }),
    __metadata("design:type", String)
], HouseholdMember.prototype, "householdId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => household_entity_1.Household, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'household_id' }),
    __metadata("design:type", household_entity_1.Household)
], HouseholdMember.prototype, "household", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], HouseholdMember.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], HouseholdMember.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.HouseholdRole, enumName: 'household_role' }),
    __metadata("design:type", String)
], HouseholdMember.prototype, "role", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.HouseholdMemberStatus,
        default: enums_1.HouseholdMemberStatus.ACTIVE,
        enumName: 'household_member_status',
    }),
    __metadata("design:type", String)
], HouseholdMember.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 60, nullable: true }),
    __metadata("design:type", String)
], HouseholdMember.prototype, "nickname", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', array: true, default: () => "'{}'::text[]" }),
    __metadata("design:type", Array)
], HouseholdMember.prototype, "permissions", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', name: 'joined_at' }),
    __metadata("design:type", Date)
], HouseholdMember.prototype, "joinedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'guest_expires_at' }),
    __metadata("design:type", Date)
], HouseholdMember.prototype, "guestExpiresAt", void 0);
exports.HouseholdMember = HouseholdMember = __decorate([
    (0, typeorm_1.Entity)({ name: 'household_members' }),
    (0, typeorm_1.Unique)('uq_household_members__household_id_user_id', ['householdId', 'userId']),
    (0, typeorm_1.Index)(['userId']),
    (0, typeorm_1.Index)('ix_household_members__single_owner', ['householdId'], {
        unique: true,
        where: '"role" = \'owner\' AND "status" <> \'removed\'',
    }),
    (0, typeorm_1.Check)(`("role" <> 'guest') OR ("guest_expires_at" IS NOT NULL)`)
], HouseholdMember);
//# sourceMappingURL=household-member.entity.js.map