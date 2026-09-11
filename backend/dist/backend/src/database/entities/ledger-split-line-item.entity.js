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
exports.LedgerSplitLineItem = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const ledger_entry_split_entity_1 = require("./ledger-entry-split.entity");
const transaction_line_item_entity_1 = require("./transaction-line-item.entity");
let LedgerSplitLineItem = class LedgerSplitLineItem extends base_entity_1.BaseEntity {
};
exports.LedgerSplitLineItem = LedgerSplitLineItem;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'split_id' }),
    __metadata("design:type", String)
], LedgerSplitLineItem.prototype, "splitId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => ledger_entry_split_entity_1.LedgerEntrySplit, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'split_id' }),
    __metadata("design:type", ledger_entry_split_entity_1.LedgerEntrySplit)
], LedgerSplitLineItem.prototype, "split", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'line_item_id' }),
    __metadata("design:type", String)
], LedgerSplitLineItem.prototype, "lineItemId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => transaction_line_item_entity_1.TransactionLineItem, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'line_item_id' }),
    __metadata("design:type", transaction_line_item_entity_1.TransactionLineItem)
], LedgerSplitLineItem.prototype, "lineItem", void 0);
__decorate([
    (0, money_1.MoneyColumn)({ comment: "This member's share of this line item" }),
    __metadata("design:type", Number)
], LedgerSplitLineItem.prototype, "shareAmount", void 0);
exports.LedgerSplitLineItem = LedgerSplitLineItem = __decorate([
    (0, typeorm_1.Entity)({ name: 'ledger_split_line_items' }),
    (0, typeorm_1.Index)('uq_ledger_split_line_items__split_id_line_item_id', ['splitId', 'lineItemId'], {
        unique: true,
    }),
    (0, typeorm_1.Check)(`"share_amount" >= 0`)
], LedgerSplitLineItem);
//# sourceMappingURL=ledger-split-line-item.entity.js.map