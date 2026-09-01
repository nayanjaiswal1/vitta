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
exports.TransactionLineItem = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const category_entity_1 = require("./category.entity");
const transaction_entity_1 = require("./transaction.entity");
let TransactionLineItem = class TransactionLineItem extends base_entity_1.BaseEntity {
};
exports.TransactionLineItem = TransactionLineItem;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'transaction_id' }),
    __metadata("design:type", String)
], TransactionLineItem.prototype, "transactionId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => transaction_entity_1.Transaction, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'transaction_id' }),
    __metadata("design:type", transaction_entity_1.Transaction)
], TransactionLineItem.prototype, "transaction", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'category_id' }),
    __metadata("design:type", String)
], TransactionLineItem.prototype, "categoryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => category_entity_1.Category, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'category_id' }),
    __metadata("design:type", category_entity_1.Category)
], TransactionLineItem.prototype, "category", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500 }),
    __metadata("design:type", String)
], TransactionLineItem.prototype, "description", void 0);
__decorate([
    (0, money_1.MoneyColumn)(),
    __metadata("design:type", Number)
], TransactionLineItem.prototype, "amount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'numeric', precision: 10, scale: 4, default: 1 }),
    __metadata("design:type", String)
], TransactionLineItem.prototype, "quantity", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', name: 'sort_order' }),
    __metadata("design:type", Number)
], TransactionLineItem.prototype, "sortOrder", void 0);
exports.TransactionLineItem = TransactionLineItem = __decorate([
    (0, typeorm_1.Entity)({ name: 'transaction_line_items' }),
    (0, typeorm_1.Index)(['transactionId', 'sortOrder']),
    (0, typeorm_1.Check)(`"amount" >= 0`)
], TransactionLineItem);
//# sourceMappingURL=transaction-line-item.entity.js.map