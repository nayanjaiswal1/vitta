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
exports.InvoiceLineItem = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const invoice_entity_1 = require("./invoice.entity");
let InvoiceLineItem = class InvoiceLineItem extends base_entity_1.BaseEntity {
};
exports.InvoiceLineItem = InvoiceLineItem;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'invoice_id' }),
    __metadata("design:type", String)
], InvoiceLineItem.prototype, "invoiceId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => invoice_entity_1.Invoice, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'invoice_id' }),
    __metadata("design:type", invoice_entity_1.Invoice)
], InvoiceLineItem.prototype, "invoice", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500 }),
    __metadata("design:type", String)
], InvoiceLineItem.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 1 }),
    __metadata("design:type", Number)
], InvoiceLineItem.prototype, "quantity", void 0);
__decorate([
    (0, money_1.MoneyColumn)({ comment: 'Unit price in invoice currency' }),
    __metadata("design:type", Number)
], InvoiceLineItem.prototype, "unitPrice", void 0);
__decorate([
    (0, money_1.MoneyColumn)(),
    __metadata("design:type", Number)
], InvoiceLineItem.prototype, "amount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'sort_order' }),
    __metadata("design:type", Number)
], InvoiceLineItem.prototype, "sortOrder", void 0);
exports.InvoiceLineItem = InvoiceLineItem = __decorate([
    (0, typeorm_1.Entity)({ name: 'invoice_line_items' }),
    (0, typeorm_1.Index)(['invoiceId', 'sortOrder']),
    (0, typeorm_1.Check)(`"quantity" > 0 AND "unit_price" >= 0 AND "amount" >= 0`)
], InvoiceLineItem);
//# sourceMappingURL=invoice-line-item.entity.js.map