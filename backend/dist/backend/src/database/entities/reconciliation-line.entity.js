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
exports.ReconciliationLine = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const enums_1 = require("./enums");
const reconciliation_entity_1 = require("./reconciliation.entity");
const transaction_entity_1 = require("./transaction.entity");
let ReconciliationLine = class ReconciliationLine extends base_entity_1.BaseEntity {
};
exports.ReconciliationLine = ReconciliationLine;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'reconciliation_id' }),
    __metadata("design:type", String)
], ReconciliationLine.prototype, "reconciliationId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => reconciliation_entity_1.Reconciliation, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'reconciliation_id' }),
    __metadata("design:type", reconciliation_entity_1.Reconciliation)
], ReconciliationLine.prototype, "reconciliation", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'transaction_id' }),
    __metadata("design:type", String)
], ReconciliationLine.prototype, "transactionId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => transaction_entity_1.Transaction, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'transaction_id' }),
    __metadata("design:type", transaction_entity_1.Transaction)
], ReconciliationLine.prototype, "transaction", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'is_cleared' }),
    __metadata("design:type", Boolean)
], ReconciliationLine.prototype, "isCleared", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.ReconciliationMatchConfidence,
        nullable: true,
        enumName: 'reconciliation_match_confidence',
        name: 'match_confidence',
    }),
    __metadata("design:type", String)
], ReconciliationLine.prototype, "matchConfidence", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], ReconciliationLine.prototype, "notes", void 0);
exports.ReconciliationLine = ReconciliationLine = __decorate([
    (0, typeorm_1.Entity)({ name: 'reconciliation_lines' }),
    (0, typeorm_1.Index)(['reconciliationId']),
    (0, typeorm_1.Unique)(['reconciliationId', 'transactionId'])
], ReconciliationLine);
//# sourceMappingURL=reconciliation-line.entity.js.map