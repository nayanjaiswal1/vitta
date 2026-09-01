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
exports.Invoice = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const enums_1 = require("./enums");
const invoice_line_item_entity_1 = require("./invoice-line-item.entity");
const user_entity_1 = require("./user.entity");
let Invoice = class Invoice extends base_entity_1.BaseEntity {
};
exports.Invoice = Invoice;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], Invoice.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'RESTRICT' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], Invoice.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, name: 'invoice_number' }),
    __metadata("design:type", String)
], Invoice.prototype, "invoiceNumber", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true, name: 'stripe_invoice_id' }),
    __metadata("design:type", String)
], Invoice.prototype, "stripeInvoiceId", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.InvoiceStatus,
        default: enums_1.InvoiceStatus.DRAFT,
        enumName: 'invoice_status',
    }),
    __metadata("design:type", String)
], Invoice.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.SubscriptionTier, enumName: 'subscription_tier' }),
    __metadata("design:type", String)
], Invoice.prototype, "tier", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.BillingCycle, enumName: 'billing_cycle' }),
    __metadata("design:type", String)
], Invoice.prototype, "billingCycle", void 0);
__decorate([
    (0, money_1.MoneyColumn)(),
    __metadata("design:type", Number)
], Invoice.prototype, "subtotal", void 0);
__decorate([
    (0, money_1.MoneyColumn)({ default: 0 }),
    __metadata("design:type", Number)
], Invoice.prototype, "tax", void 0);
__decorate([
    (0, money_1.MoneyColumn)({ default: 0 }),
    __metadata("design:type", Number)
], Invoice.prototype, "discount", void 0);
__decorate([
    (0, money_1.MoneyColumn)(),
    __metadata("design:type", Number)
], Invoice.prototype, "total", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 3, default: 'USD' }),
    __metadata("design:type", String)
], Invoice.prototype, "currency", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', name: 'period_start' }),
    __metadata("design:type", Date)
], Invoice.prototype, "periodStart", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', name: 'period_end' }),
    __metadata("design:type", Date)
], Invoice.prototype, "periodEnd", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'due_date' }),
    __metadata("design:type", Date)
], Invoice.prototype, "dueDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'paid_at' }),
    __metadata("design:type", Date)
], Invoice.prototype, "paidAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 60, nullable: true, name: 'payment_method' }),
    __metadata("design:type", String)
], Invoice.prototype, "paymentMethod", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 1024, nullable: true, name: 'receipt_url' }),
    __metadata("design:type", String)
], Invoice.prototype, "receiptUrl", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 1024, nullable: true, name: 'pdf_url' }),
    __metadata("design:type", String)
], Invoice.prototype, "pdfUrl", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], Invoice.prototype, "metadata", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => invoice_line_item_entity_1.InvoiceLineItem, (li) => li.invoice),
    __metadata("design:type", Array)
], Invoice.prototype, "lineItems", void 0);
exports.Invoice = Invoice = __decorate([
    (0, typeorm_1.Entity)({ name: 'invoices' }),
    (0, typeorm_1.Index)(['userId', 'status']),
    (0, typeorm_1.Index)(['stripeInvoiceId'], { unique: true, where: '"stripe_invoice_id" IS NOT NULL' }),
    (0, typeorm_1.Index)(['invoiceNumber'], { unique: true }),
    (0, typeorm_1.Check)(`"total" >= 0 AND "subtotal" >= 0 AND "tax" >= 0 AND "discount" >= 0`),
    (0, typeorm_1.Check)(`"currency" = upper("currency") AND length("currency") = 3`)
], Invoice);
//# sourceMappingURL=invoice.entity.js.map