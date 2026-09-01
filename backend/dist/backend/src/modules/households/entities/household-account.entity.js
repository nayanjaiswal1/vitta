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
exports.HouseholdAccount = exports.AccountSharingType = void 0;
const typeorm_1 = require("typeorm");
const household_entity_1 = require("./household.entity");
const account_entity_1 = require("../../accounts/entities/account.entity");
const user_entity_1 = require("../../auth/entities/user.entity");
var AccountSharingType;
(function (AccountSharingType) {
    AccountSharingType["FULLY_SHARED"] = "FULLY_SHARED";
    AccountSharingType["PERSONAL"] = "PERSONAL";
    AccountSharingType["RESTRICTED"] = "RESTRICTED";
})(AccountSharingType || (exports.AccountSharingType = AccountSharingType = {}));
let HouseholdAccount = class HouseholdAccount {
};
exports.HouseholdAccount = HouseholdAccount;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], HouseholdAccount.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], HouseholdAccount.prototype, "householdId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => household_entity_1.Household, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'householdId' }),
    __metadata("design:type", household_entity_1.Household)
], HouseholdAccount.prototype, "household", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], HouseholdAccount.prototype, "accountId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => account_entity_1.Account, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'accountId' }),
    __metadata("design:type", account_entity_1.Account)
], HouseholdAccount.prototype, "account", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: AccountSharingType }),
    __metadata("design:type", String)
], HouseholdAccount.prototype, "sharingType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true }),
    __metadata("design:type", String)
], HouseholdAccount.prototype, "ownedBy", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'ownedBy' }),
    __metadata("design:type", user_entity_1.User)
], HouseholdAccount.prototype, "owner", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', array: true, default: [] }),
    __metadata("design:type", Array)
], HouseholdAccount.prototype, "visibleTo", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', array: true, default: [] }),
    __metadata("design:type", Array)
], HouseholdAccount.prototype, "hiddenFrom", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 100, nullable: true }),
    __metadata("design:type", String)
], HouseholdAccount.prototype, "displayNameOverride", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], HouseholdAccount.prototype, "includeInHouseholdTotals", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], HouseholdAccount.prototype, "addedBy", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User),
    (0, typeorm_1.JoinColumn)({ name: 'addedBy' }),
    __metadata("design:type", user_entity_1.User)
], HouseholdAccount.prototype, "addedByUser", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], HouseholdAccount.prototype, "addedAt", void 0);
__decorate([
    (0, typeorm_1.DeleteDateColumn)(),
    __metadata("design:type", Date)
], HouseholdAccount.prototype, "removedAt", void 0);
exports.HouseholdAccount = HouseholdAccount = __decorate([
    (0, typeorm_1.Entity)('household_accounts'),
    (0, typeorm_1.Unique)(['householdId', 'accountId']),
    (0, typeorm_1.Index)(['householdId']),
    (0, typeorm_1.Index)(['accountId']),
    (0, typeorm_1.Index)('idx_household_accounts_visible_to', { synchronize: false }),
    (0, typeorm_1.Index)('idx_household_accounts_hidden_from', { synchronize: false })
], HouseholdAccount);
//# sourceMappingURL=household-account.entity.js.map