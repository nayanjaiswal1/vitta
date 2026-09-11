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
exports.LedgerEntrySplit = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const ledger_entry_entity_1 = require("./ledger-entry.entity");
const ledger_group_member_entity_1 = require("./ledger-group-member.entity");
const ledger_split_line_item_entity_1 = require("./ledger-split-line-item.entity");
let LedgerEntrySplit = class LedgerEntrySplit extends base_entity_1.BaseEntity {
};
exports.LedgerEntrySplit = LedgerEntrySplit;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'entry_id' }),
    __metadata("design:type", String)
], LedgerEntrySplit.prototype, "entryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => ledger_entry_entity_1.LedgerEntry, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'entry_id' }),
    __metadata("design:type", ledger_entry_entity_1.LedgerEntry)
], LedgerEntrySplit.prototype, "entry", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'member_id' }),
    __metadata("design:type", String)
], LedgerEntrySplit.prototype, "memberId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => ledger_group_member_entity_1.LedgerGroupMember, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'member_id' }),
    __metadata("design:type", ledger_group_member_entity_1.LedgerGroupMember)
], LedgerEntrySplit.prototype, "member", void 0);
__decorate([
    (0, money_1.MoneyColumn)({ comment: 'This member’s share of the entry amount' }),
    __metadata("design:type", Number)
], LedgerEntrySplit.prototype, "shareAmount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'numeric', precision: 10, scale: 4, nullable: true, name: 'share_units' }),
    __metadata("design:type", String)
], LedgerEntrySplit.prototype, "shareUnits", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => ledger_split_line_item_entity_1.LedgerSplitLineItem, (li) => li.split),
    __metadata("design:type", Array)
], LedgerEntrySplit.prototype, "lineItems", void 0);
exports.LedgerEntrySplit = LedgerEntrySplit = __decorate([
    (0, typeorm_1.Entity)({ name: 'ledger_entry_splits' }),
    (0, typeorm_1.Index)('uq_ledger_entry_splits__entry_id_member_id', ['entryId', 'memberId'], {
        unique: true,
    }),
    (0, typeorm_1.Check)(`"share_amount" >= 0`)
], LedgerEntrySplit);
//# sourceMappingURL=ledger-entry-split.entity.js.map