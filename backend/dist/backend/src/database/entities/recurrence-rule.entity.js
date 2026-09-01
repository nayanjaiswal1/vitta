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
exports.RecurrenceRule = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const enums_1 = require("./enums");
const user_entity_1 = require("./user.entity");
let RecurrenceRule = class RecurrenceRule extends base_entity_1.BaseEntity {
};
exports.RecurrenceRule = RecurrenceRule;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], RecurrenceRule.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], RecurrenceRule.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.RecurrencePeriod, enumName: 'recurrence_period' }),
    __metadata("design:type", String)
], RecurrenceRule.prototype, "period", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'smallint', default: 1 }),
    __metadata("design:type", Number)
], RecurrenceRule.prototype, "interval", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'smallint', array: true, nullable: true, name: 'days_of_week' }),
    __metadata("design:type", Array)
], RecurrenceRule.prototype, "daysOfWeek", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'smallint', nullable: true, name: 'day_of_month' }),
    __metadata("design:type", Number)
], RecurrenceRule.prototype, "dayOfMonth", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', name: 'start_date' }),
    __metadata("design:type", Date)
], RecurrenceRule.prototype, "startDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true, name: 'end_date' }),
    __metadata("design:type", Date)
], RecurrenceRule.prototype, "endDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true, name: 'max_occurrences' }),
    __metadata("design:type", Number)
], RecurrenceRule.prototype, "maxOccurrences", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'occurrences_completed' }),
    __metadata("design:type", Number)
], RecurrenceRule.prototype, "occurrencesCompleted", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'last_run_at' }),
    __metadata("design:type", Date)
], RecurrenceRule.prototype, "lastRunAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'next_run_at' }),
    __metadata("design:type", Date)
], RecurrenceRule.prototype, "nextRunAt", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.RecurrenceStatus,
        default: enums_1.RecurrenceStatus.ACTIVE,
        enumName: 'recurrence_status',
    }),
    __metadata("design:type", String)
], RecurrenceRule.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb' }),
    __metadata("design:type", Object)
], RecurrenceRule.prototype, "template", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 32, name: 'template_kind' }),
    __metadata("design:type", String)
], RecurrenceRule.prototype, "templateKind", void 0);
exports.RecurrenceRule = RecurrenceRule = __decorate([
    (0, typeorm_1.Entity)({ name: 'recurrence_rules' }),
    (0, typeorm_1.Index)(['userId', 'status', 'nextRunAt']),
    (0, typeorm_1.Check)(`"interval" >= 1 AND ("max_occurrences" IS NULL OR "max_occurrences" >= 1) AND ("occurrences_completed" >= 0)`)
], RecurrenceRule);
//# sourceMappingURL=recurrence-rule.entity.js.map