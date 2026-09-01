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
exports.Reminder = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const transformers_1 = require("../common/transformers");
const account_entity_1 = require("./account.entity");
const category_entity_1 = require("./category.entity");
const enums_1 = require("./enums");
const recurrence_rule_entity_1 = require("./recurrence-rule.entity");
const user_entity_1 = require("./user.entity");
let Reminder = class Reminder extends base_entity_1.SoftDeletableEntity {
};
exports.Reminder = Reminder;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], Reminder.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], Reminder.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255 }),
    __metadata("design:type", String)
], Reminder.prototype, "title", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], Reminder.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.ReminderKind, enumName: 'reminder_kind' }),
    __metadata("design:type", String)
], Reminder.prototype, "kind", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', name: 'due_date' }),
    __metadata("design:type", Date)
], Reminder.prototype, "dueDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'recurrence_rule_id' }),
    __metadata("design:type", String)
], Reminder.prototype, "recurrenceRuleId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => recurrence_rule_entity_1.RecurrenceRule, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'recurrence_rule_id' }),
    __metadata("design:type", recurrence_rule_entity_1.RecurrenceRule)
], Reminder.prototype, "recurrenceRule", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'numeric',
        precision: 19,
        scale: 4,
        nullable: true,
        transformer: transformers_1.numericTransformer,
    }),
    __metadata("design:type", Number)
], Reminder.prototype, "amount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 3, default: 'USD' }),
    __metadata("design:type", String)
], Reminder.prototype, "currency", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.ReminderStatus,
        default: enums_1.ReminderStatus.ACTIVE,
        enumName: 'reminder_status',
    }),
    __metadata("design:type", String)
], Reminder.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'notification_enabled' }),
    __metadata("design:type", Boolean)
], Reminder.prototype, "notificationEnabled", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'smallint', default: 1, name: 'notify_days_before' }),
    __metadata("design:type", Number)
], Reminder.prototype, "notifyDaysBefore", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'category_id' }),
    __metadata("design:type", String)
], Reminder.prototype, "categoryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => category_entity_1.Category, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'category_id' }),
    __metadata("design:type", category_entity_1.Category)
], Reminder.prototype, "category", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'account_id' }),
    __metadata("design:type", String)
], Reminder.prototype, "accountId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => account_entity_1.Account, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'account_id' }),
    __metadata("design:type", account_entity_1.Account)
], Reminder.prototype, "account", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'ledger_entry_id' }),
    __metadata("design:type", String)
], Reminder.prototype, "ledgerEntryId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'last_notified_at' }),
    __metadata("design:type", Date)
], Reminder.prototype, "lastNotifiedAt", void 0);
exports.Reminder = Reminder = __decorate([
    (0, typeorm_1.Entity)({ name: 'reminders' }),
    (0, typeorm_1.Index)(['userId', 'status', 'dueDate']),
    (0, typeorm_1.Check)(`"notify_days_before" >= 0 AND "notify_days_before" <= 365`),
    (0, typeorm_1.Check)(`"amount" IS NULL OR "amount" >= 0`)
], Reminder);
//# sourceMappingURL=reminder.entity.js.map