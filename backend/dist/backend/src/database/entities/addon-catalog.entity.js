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
exports.AddonCatalog = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const enums_1 = require("./enums");
let AddonCatalog = class AddonCatalog extends base_entity_1.BaseEntity {
};
exports.AddonCatalog = AddonCatalog;
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 80 }),
    __metadata("design:type", String)
], AddonCatalog.prototype, "slug", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120 }),
    __metadata("design:type", String)
], AddonCatalog.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], AddonCatalog.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.AddonKind, enumName: 'addon_kind' }),
    __metadata("design:type", String)
], AddonCatalog.prototype, "kind", void 0);
__decorate([
    (0, money_1.MoneyColumn)(),
    __metadata("design:type", Number)
], AddonCatalog.prototype, "price", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 3, default: 'USD' }),
    __metadata("design:type", String)
], AddonCatalog.prototype, "currency", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Number)
], AddonCatalog.prototype, "quantity", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 40, nullable: true }),
    __metadata("design:type", String)
], AddonCatalog.prototype, "unit", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'is_recurring' }),
    __metadata("design:type", Boolean)
], AddonCatalog.prototype, "isRecurring", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.BillingCycle,
        nullable: true,
        enumName: 'billing_cycle',
        name: 'billing_cycle',
    }),
    __metadata("design:type", String)
], AddonCatalog.prototype, "billingCycle", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true, name: 'validity_days' }),
    __metadata("design:type", Number)
], AddonCatalog.prototype, "validityDays", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'is_active' }),
    __metadata("design:type", Boolean)
], AddonCatalog.prototype, "isActive", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'sort_order' }),
    __metadata("design:type", Number)
], AddonCatalog.prototype, "sortOrder", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true, name: 'stripe_price_id' }),
    __metadata("design:type", String)
], AddonCatalog.prototype, "stripePriceId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], AddonCatalog.prototype, "metadata", void 0);
exports.AddonCatalog = AddonCatalog = __decorate([
    (0, typeorm_1.Entity)({ name: 'addon_catalog' }),
    (0, typeorm_1.Index)(['slug'], { unique: true }),
    (0, typeorm_1.Check)(`"price" >= 0`),
    (0, typeorm_1.Check)(`"currency" = upper("currency") AND length("currency") = 3`)
], AddonCatalog);
//# sourceMappingURL=addon-catalog.entity.js.map