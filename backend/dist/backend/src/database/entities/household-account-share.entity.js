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
exports.HouseholdAccountShare = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const account_entity_1 = require("./account.entity");
const household_entity_1 = require("./household.entity");
let HouseholdAccountShare = class HouseholdAccountShare extends base_entity_1.BaseEntity {
};
exports.HouseholdAccountShare = HouseholdAccountShare;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'household_id' }),
    __metadata("design:type", String)
], HouseholdAccountShare.prototype, "householdId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => household_entity_1.Household, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'household_id' }),
    __metadata("design:type", household_entity_1.Household)
], HouseholdAccountShare.prototype, "household", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'account_id' }),
    __metadata("design:type", String)
], HouseholdAccountShare.prototype, "accountId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => account_entity_1.Account, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'account_id' }),
    __metadata("design:type", account_entity_1.Account)
], HouseholdAccountShare.prototype, "account", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'is_shared' }),
    __metadata("design:type", Boolean)
], HouseholdAccountShare.prototype, "isShared", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', array: true, default: () => "'{}'::uuid[]", name: 'visible_to' }),
    __metadata("design:type", Array)
], HouseholdAccountShare.prototype, "visibleTo", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', array: true, default: () => "'{}'::uuid[]", name: 'hidden_from' }),
    __metadata("design:type", Array)
], HouseholdAccountShare.prototype, "hiddenFrom", void 0);
exports.HouseholdAccountShare = HouseholdAccountShare = __decorate([
    (0, typeorm_1.Entity)({ name: 'household_account_shares' }),
    (0, typeorm_1.Unique)('uq_household_account_shares__household_id_account_id', ['householdId', 'accountId']),
    (0, typeorm_1.Index)('ix_household_account_shares__visible_to_gin', { synchronize: false }),
    (0, typeorm_1.Index)('ix_household_account_shares__hidden_from_gin', { synchronize: false })
], HouseholdAccountShare);
//# sourceMappingURL=household-account-share.entity.js.map