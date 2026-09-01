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
exports.Addon = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const addon_catalog_entity_1 = require("./addon-catalog.entity");
const enums_1 = require("./enums");
const user_entity_1 = require("./user.entity");
let Addon = class Addon extends base_entity_1.BaseEntity {
};
exports.Addon = Addon;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], Addon.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], Addon.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'catalog_id' }),
    __metadata("design:type", String)
], Addon.prototype, "catalogId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => addon_catalog_entity_1.AddonCatalog, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'catalog_id' }),
    __metadata("design:type", addon_catalog_entity_1.AddonCatalog)
], Addon.prototype, "catalog", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120 }),
    __metadata("design:type", String)
], Addon.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.AddonKind, enumName: 'addon_kind' }),
    __metadata("design:type", String)
], Addon.prototype, "kind", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.AddonStatus,
        default: enums_1.AddonStatus.ACTIVE,
        enumName: 'addon_status',
    }),
    __metadata("design:type", String)
], Addon.prototype, "status", void 0);
__decorate([
    (0, money_1.MoneyColumn)(),
    __metadata("design:type", Number)
], Addon.prototype, "price", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 3, default: 'USD' }),
    __metadata("design:type", String)
], Addon.prototype, "currency", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'is_recurring' }),
    __metadata("design:type", Boolean)
], Addon.prototype, "isRecurring", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Number)
], Addon.prototype, "quantity", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 40, nullable: true }),
    __metadata("design:type", String)
], Addon.prototype, "unit", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true, name: 'stripe_subscription_item_id' }),
    __metadata("design:type", String)
], Addon.prototype, "stripeSubscriptionItemId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'valid_from' }),
    __metadata("design:type", Date)
], Addon.prototype, "validFrom", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'valid_until' }),
    __metadata("design:type", Date)
], Addon.prototype, "validUntil", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'purchased_at' }),
    __metadata("design:type", Date)
], Addon.prototype, "purchasedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'canceled_at' }),
    __metadata("design:type", Date)
], Addon.prototype, "canceledAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], Addon.prototype, "metadata", void 0);
exports.Addon = Addon = __decorate([
    (0, typeorm_1.Entity)({ name: 'addons' }),
    (0, typeorm_1.Index)(['userId', 'status']),
    (0, typeorm_1.Check)(`"price" >= 0`),
    (0, typeorm_1.Check)(`"currency" = upper("currency") AND length("currency") = 3`)
], Addon);
//# sourceMappingURL=addon.entity.js.map