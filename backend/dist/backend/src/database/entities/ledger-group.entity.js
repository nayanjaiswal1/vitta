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
exports.LedgerGroup = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const enums_1 = require("./enums");
const household_entity_1 = require("./household.entity");
const ledger_entry_entity_1 = require("./ledger-entry.entity");
const ledger_group_member_entity_1 = require("./ledger-group-member.entity");
const user_entity_1 = require("./user.entity");
let LedgerGroup = class LedgerGroup extends base_entity_1.SoftDeletableEntity {
};
exports.LedgerGroup = LedgerGroup;
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 200 }),
    __metadata("design:type", String)
], LedgerGroup.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], LedgerGroup.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.LedgerGroupType, enumName: 'ledger_group_type' }),
    __metadata("design:type", String)
], LedgerGroup.prototype, "type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 3, default: 'USD' }),
    __metadata("design:type", String)
], LedgerGroup.prototype, "currency", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true }),
    __metadata("design:type", String)
], LedgerGroup.prototype, "icon", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 16, nullable: true }),
    __metadata("design:type", String)
], LedgerGroup.prototype, "color", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'is_active' }),
    __metadata("design:type", Boolean)
], LedgerGroup.prototype, "isActive", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'smallint', default: 2, name: 'participant_count' }),
    __metadata("design:type", Number)
], LedgerGroup.prototype, "participantCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'owner_user_id' }),
    __metadata("design:type", String)
], LedgerGroup.prototype, "ownerUserId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'RESTRICT' }),
    (0, typeorm_1.JoinColumn)({ name: 'owner_user_id' }),
    __metadata("design:type", user_entity_1.User)
], LedgerGroup.prototype, "ownerUser", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'household_id' }),
    __metadata("design:type", String)
], LedgerGroup.prototype, "householdId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => household_entity_1.Household, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'household_id' }),
    __metadata("design:type", household_entity_1.Household)
], LedgerGroup.prototype, "household", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'bigint', nullable: true, name: 'splitwise_id' }),
    __metadata("design:type", String)
], LedgerGroup.prototype, "splitwiseId", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => ledger_group_member_entity_1.LedgerGroupMember, (m) => m.group),
    __metadata("design:type", Array)
], LedgerGroup.prototype, "members", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => ledger_entry_entity_1.LedgerEntry, (e) => e.group),
    __metadata("design:type", Array)
], LedgerGroup.prototype, "entries", void 0);
exports.LedgerGroup = LedgerGroup = __decorate([
    (0, typeorm_1.Entity)({ name: 'ledger_groups' }),
    (0, typeorm_1.Index)(['ownerUserId', 'type']),
    (0, typeorm_1.Index)(['type', 'isActive']),
    (0, typeorm_1.Index)('uq_ledger_groups__splitwise_id', ['splitwiseId'], {
        unique: true,
        where: '"splitwise_id" IS NOT NULL',
    }),
    (0, typeorm_1.Check)(`"currency" = upper("currency") AND length("currency") = 3`),
    (0, typeorm_1.Check)(`("type" = 'one_to_one' AND "participant_count" = 2) OR ("type" <> 'one_to_one' AND "participant_count" >= 2)`)
], LedgerGroup);
//# sourceMappingURL=ledger-group.entity.js.map