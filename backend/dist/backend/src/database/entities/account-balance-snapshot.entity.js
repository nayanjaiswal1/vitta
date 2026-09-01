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
exports.AccountBalanceSnapshot = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const account_entity_1 = require("./account.entity");
let AccountBalanceSnapshot = class AccountBalanceSnapshot extends base_entity_1.BaseEntity {
};
exports.AccountBalanceSnapshot = AccountBalanceSnapshot;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'account_id' }),
    __metadata("design:type", String)
], AccountBalanceSnapshot.prototype, "accountId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => account_entity_1.Account, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'account_id' }),
    __metadata("design:type", account_entity_1.Account)
], AccountBalanceSnapshot.prototype, "account", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', name: 'snapshot_date' }),
    __metadata("design:type", Date)
], AccountBalanceSnapshot.prototype, "snapshotDate", void 0);
__decorate([
    (0, money_1.MoneyColumn)(),
    __metadata("design:type", Number)
], AccountBalanceSnapshot.prototype, "balance", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'is_manual_entry' }),
    __metadata("design:type", Boolean)
], AccountBalanceSnapshot.prototype, "isManualEntry", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], AccountBalanceSnapshot.prototype, "notes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'recorded_by_user_id' }),
    __metadata("design:type", String)
], AccountBalanceSnapshot.prototype, "recordedByUserId", void 0);
exports.AccountBalanceSnapshot = AccountBalanceSnapshot = __decorate([
    (0, typeorm_1.Entity)({ name: 'account_balance_snapshots' }),
    (0, typeorm_1.Unique)('uq_account_balance_snapshots__account_id_snapshot_date', ['accountId', 'snapshotDate']),
    (0, typeorm_1.Index)(['accountId', 'snapshotDate'])
], AccountBalanceSnapshot);
//# sourceMappingURL=account-balance-snapshot.entity.js.map