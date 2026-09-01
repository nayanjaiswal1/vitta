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
exports.InvestmentLot = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const account_entity_1 = require("./account.entity");
const enums_1 = require("./enums");
const user_entity_1 = require("./user.entity");
let InvestmentLot = class InvestmentLot extends base_entity_1.SoftDeletableEntity {
};
exports.InvestmentLot = InvestmentLot;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], InvestmentLot.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], InvestmentLot.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'account_id' }),
    __metadata("design:type", String)
], InvestmentLot.prototype, "accountId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => account_entity_1.Account, { onDelete: 'RESTRICT' }),
    (0, typeorm_1.JoinColumn)({ name: 'account_id' }),
    __metadata("design:type", account_entity_1.Account)
], InvestmentLot.prototype, "account", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120 }),
    __metadata("design:type", String)
], InvestmentLot.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 32, nullable: true }),
    __metadata("design:type", String)
], InvestmentLot.prototype, "symbol", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.InvestmentInstrument, enumName: 'investment_instrument' }),
    __metadata("design:type", String)
], InvestmentLot.prototype, "instrument", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'numeric', precision: 28, scale: 10 }),
    __metadata("design:type", String)
], InvestmentLot.prototype, "quantity", void 0);
__decorate([
    (0, money_1.MoneyColumn)({ comment: 'Total cost basis at purchase' }),
    __metadata("design:type", Number)
], InvestmentLot.prototype, "investedAmount", void 0);
__decorate([
    (0, money_1.MoneyColumn)({ comment: 'Last-known market value across the lot' }),
    __metadata("design:type", Number)
], InvestmentLot.prototype, "currentValue", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 3, default: 'USD' }),
    __metadata("design:type", String)
], InvestmentLot.prototype, "currency", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', name: 'purchase_date' }),
    __metadata("design:type", Date)
], InvestmentLot.prototype, "purchaseDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true, name: 'maturity_date' }),
    __metadata("design:type", Date)
], InvestmentLot.prototype, "maturityDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true }),
    __metadata("design:type", String)
], InvestmentLot.prototype, "broker", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true, name: 'external_account_ref' }),
    __metadata("design:type", String)
], InvestmentLot.prototype, "externalAccountRef", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'price_updated_at' }),
    __metadata("design:type", Date)
], InvestmentLot.prototype, "priceUpdatedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], InvestmentLot.prototype, "metadata", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], InvestmentLot.prototype, "notes", void 0);
exports.InvestmentLot = InvestmentLot = __decorate([
    (0, typeorm_1.Entity)({ name: 'investment_lots' }),
    (0, typeorm_1.Index)(['userId', 'instrument']),
    (0, typeorm_1.Index)(['accountId']),
    (0, typeorm_1.Check)(`"quantity" > 0`),
    (0, typeorm_1.Check)(`"invested_amount" >= 0`),
    (0, typeorm_1.Check)(`"current_value" >= 0`)
], InvestmentLot);
//# sourceMappingURL=investment-lot.entity.js.map