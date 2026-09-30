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
exports.LedgerGroupMember = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const enums_1 = require("./enums");
const ledger_group_entity_1 = require("./ledger-group.entity");
const user_entity_1 = require("./user.entity");
let LedgerGroupMember = class LedgerGroupMember extends base_entity_1.SoftDeletableEntity {
    get displayLabel() {
        if (this.displayName) {
            return this.displayName;
        }
        if (this.user) {
            return `${this.user.firstName} ${this.user.lastName}`.trim();
        }
        return this.externalEmail || this.externalPhone || this.userId || this.id;
    }
};
exports.LedgerGroupMember = LedgerGroupMember;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'group_id' }),
    __metadata("design:type", String)
], LedgerGroupMember.prototype, "groupId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => ledger_group_entity_1.LedgerGroup, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'group_id' }),
    __metadata("design:type", ledger_group_entity_1.LedgerGroup)
], LedgerGroupMember.prototype, "group", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'user_id' }),
    __metadata("design:type", String)
], LedgerGroupMember.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], LedgerGroupMember.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true, name: 'display_name' }),
    __metadata("design:type", String)
], LedgerGroupMember.prototype, "displayName", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'citext', nullable: true, name: 'external_email' }),
    __metadata("design:type", String)
], LedgerGroupMember.prototype, "externalEmail", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 32, nullable: true, name: 'external_phone' }),
    __metadata("design:type", String)
], LedgerGroupMember.prototype, "externalPhone", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.LedgerMemberRole,
        default: enums_1.LedgerMemberRole.MEMBER,
        enumName: 'ledger_member_role',
    }),
    __metadata("design:type", String)
], LedgerGroupMember.prototype, "role", void 0);
__decorate([
    (0, money_1.MoneyColumn)({ default: 0, comment: 'Cached net balance; positive = owed to this member' }),
    __metadata("design:type", Number)
], LedgerGroupMember.prototype, "balance", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'is_active' }),
    __metadata("design:type", Boolean)
], LedgerGroupMember.prototype, "isActive", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'left_at' }),
    __metadata("design:type", Date)
], LedgerGroupMember.prototype, "leftAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'bigint', nullable: true, name: 'splitwise_id' }),
    __metadata("design:type", String)
], LedgerGroupMember.prototype, "splitwiseId", void 0);
exports.LedgerGroupMember = LedgerGroupMember = __decorate([
    (0, typeorm_1.Entity)({ name: 'ledger_group_members' }),
    (0, typeorm_1.Index)('uq_ledger_group_members__group_id_user_id', ['groupId', 'userId'], {
        unique: true,
        where: '"user_id" IS NOT NULL',
    }),
    (0, typeorm_1.Index)('uq_ledger_group_members__group_id_splitwise_id', ['groupId', 'splitwiseId'], {
        unique: true,
        where: '"splitwise_id" IS NOT NULL',
    }),
    (0, typeorm_1.Index)(['groupId', 'role'])
], LedgerGroupMember);
//# sourceMappingURL=ledger-group-member.entity.js.map