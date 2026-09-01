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
exports.GeneratedReport = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const enums_1 = require("./enums");
const report_entity_1 = require("./report.entity");
const user_entity_1 = require("./user.entity");
let GeneratedReport = class GeneratedReport extends base_entity_1.BaseEntity {
};
exports.GeneratedReport = GeneratedReport;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], GeneratedReport.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], GeneratedReport.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'report_id' }),
    __metadata("design:type", String)
], GeneratedReport.prototype, "reportId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => report_entity_1.Report, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'report_id' }),
    __metadata("design:type", report_entity_1.Report)
], GeneratedReport.prototype, "report", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.ReportFormat,
        enumName: 'report_format',
    }),
    __metadata("design:type", String)
], GeneratedReport.prototype, "format", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.GeneratedReportStatus,
        default: enums_1.GeneratedReportStatus.PENDING,
        enumName: 'generated_report_status',
    }),
    __metadata("design:type", String)
], GeneratedReport.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 1024, nullable: true, name: 'file_path' }),
    __metadata("design:type", String)
], GeneratedReport.prototype, "filePath", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'bigint', nullable: true, name: 'file_size_bytes' }),
    __metadata("design:type", String)
], GeneratedReport.prototype, "fileSizeBytes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true, name: 'error_message' }),
    __metadata("design:type", String)
], GeneratedReport.prototype, "errorMessage", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'completed_at' }),
    __metadata("design:type", Date)
], GeneratedReport.prototype, "completedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'expires_at' }),
    __metadata("design:type", Date)
], GeneratedReport.prototype, "expiresAt", void 0);
exports.GeneratedReport = GeneratedReport = __decorate([
    (0, typeorm_1.Entity)({ name: 'generated_reports' }),
    (0, typeorm_1.Index)(['userId', 'createdAt']),
    (0, typeorm_1.Index)(['reportId'])
], GeneratedReport);
//# sourceMappingURL=generated-report.entity.js.map