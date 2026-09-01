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
exports.ImportLog = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const enums_1 = require("./enums");
const user_entity_1 = require("./user.entity");
let ImportLog = class ImportLog extends base_entity_1.BaseEntity {
};
exports.ImportLog = ImportLog;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], ImportLog.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], ImportLog.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, name: 'file_name' }),
    __metadata("design:type", String)
], ImportLog.prototype, "fileName", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.ImportSourceKind,
        enumName: 'import_source_kind',
        name: 'source_kind',
    }),
    __metadata("design:type", String)
], ImportLog.prototype, "sourceKind", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'bigint', nullable: true, name: 'file_size_bytes' }),
    __metadata("design:type", String)
], ImportLog.prototype, "fileSizeBytes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 1024, nullable: true, name: 'file_path' }),
    __metadata("design:type", String)
], ImportLog.prototype, "filePath", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.ImportStatus,
        default: enums_1.ImportStatus.PENDING,
        enumName: 'import_status',
    }),
    __metadata("design:type", String)
], ImportLog.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'total_records' }),
    __metadata("design:type", Number)
], ImportLog.prototype, "totalRecords", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'successful_records' }),
    __metadata("design:type", Number)
], ImportLog.prototype, "successfulRecords", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'failed_records' }),
    __metadata("design:type", Number)
], ImportLog.prototype, "failedRecords", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'duplicate_records' }),
    __metadata("design:type", Number)
], ImportLog.prototype, "duplicateRecords", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Array)
], ImportLog.prototype, "errors", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], ImportLog.prototype, "metadata", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'started_at' }),
    __metadata("design:type", Date)
], ImportLog.prototype, "startedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'completed_at' }),
    __metadata("design:type", Date)
], ImportLog.prototype, "completedAt", void 0);
exports.ImportLog = ImportLog = __decorate([
    (0, typeorm_1.Entity)({ name: 'import_logs' }),
    (0, typeorm_1.Index)(['userId', 'createdAt']),
    (0, typeorm_1.Index)(['status'])
], ImportLog);
//# sourceMappingURL=import-log.entity.js.map