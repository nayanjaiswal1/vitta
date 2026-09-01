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
exports.Reconciliation = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const enums_1 = require("./enums");
const account_entity_1 = require("./account.entity");
const user_entity_1 = require("./user.entity");
let Reconciliation = class Reconciliation extends base_entity_1.SoftDeletableEntity {
};
exports.Reconciliation = Reconciliation;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], Reconciliation.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], Reconciliation.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'account_id' }),
    __metadata("design:type", String)
], Reconciliation.prototype, "accountId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => account_entity_1.Account, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'account_id' }),
    __metadata("design:type", account_entity_1.Account)
], Reconciliation.prototype, "account", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', name: 'statement_date' }),
    __metadata("design:type", Date)
], Reconciliation.prototype, "statementDate", void 0);
__decorate([
    (0, money_1.MoneyColumn)({ name: 'statement_balance', comment: 'Closing balance per bank statement' }),
    __metadata("design:type", Number)
], Reconciliation.prototype, "statementBalance", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'varchar',
        length: 3,
        default: 'USD',
        name: 'currency',
    }),
    __metadata("design:type", String)
], Reconciliation.prototype, "currency", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.ReconciliationStatus,
        default: enums_1.ReconciliationStatus.IN_PROGRESS,
        enumName: 'reconciliation_status',
    }),
    __metadata("design:type", String)
], Reconciliation.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], Reconciliation.prototype, "notes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'completed_at' }),
    __metadata("design:type", Date)
], Reconciliation.prototype, "completedAt", void 0);
exports.Reconciliation = Reconciliation = __decorate([
    (0, typeorm_1.Entity)({ name: 'reconciliations' }),
    (0, typeorm_1.Index)(['userId', 'createdAt']),
    (0, typeorm_1.Index)(['accountId']),
    (0, typeorm_1.Check)(`"statement_balance" >= 0`)
], Reconciliation);
//# sourceMappingURL=reconciliation.entity.js.map