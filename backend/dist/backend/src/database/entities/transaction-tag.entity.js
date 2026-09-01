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
exports.TransactionTag = void 0;
const typeorm_1 = require("typeorm");
const tag_entity_1 = require("./tag.entity");
const transaction_entity_1 = require("./transaction.entity");
let TransactionTag = class TransactionTag {
};
exports.TransactionTag = TransactionTag;
__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: 'uuid', name: 'transaction_id' }),
    __metadata("design:type", String)
], TransactionTag.prototype, "transactionId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => transaction_entity_1.Transaction, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'transaction_id' }),
    __metadata("design:type", transaction_entity_1.Transaction)
], TransactionTag.prototype, "transaction", void 0);
__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: 'uuid', name: 'tag_id' }),
    __metadata("design:type", String)
], TransactionTag.prototype, "tagId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => tag_entity_1.Tag, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'tag_id' }),
    __metadata("design:type", tag_entity_1.Tag)
], TransactionTag.prototype, "tag", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', name: 'created_at', default: () => 'now()' }),
    __metadata("design:type", Date)
], TransactionTag.prototype, "createdAt", void 0);
exports.TransactionTag = TransactionTag = __decorate([
    (0, typeorm_1.Entity)({ name: 'transaction_tags' })
], TransactionTag);
//# sourceMappingURL=transaction-tag.entity.js.map