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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatementSyncController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const platform_express_1 = require("@nestjs/platform-express");
const throttler_1 = require("@nestjs/throttler");
const bull_1 = require("@nestjs/bull");
const entities_1 = require("../../database/entities");
const job_monitor_service_1 = require("../job-monitor/job-monitor.service");
const statement_sync_processor_1 = require("./statement-sync.processor");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const block_demo_decorator_1 = require("../../common/decorators/block-demo.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const statement_sync_service_1 = require("./statement-sync.service");
const statement_uploads_service_1 = require("./statement-uploads.service");
const apply_statement_sync_dto_1 = require("./dto/apply-statement-sync.dto");
const statement_format_1 = require("./statement-format");
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
let StatementSyncController = class StatementSyncController {
    constructor(statementSyncService, statementUploadsService, jobMonitorService, queue) {
        this.statementSyncService = statementSyncService;
        this.statementUploadsService = statementUploadsService;
        this.jobMonitorService = jobMonitorService;
        this.queue = queue;
    }
    getKit(userId) {
        return this.statementSyncService.getKit(userId);
    }
    downloadTemplate(res) {
        res
            .set({
            'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition': 'attachment; filename="statement-template.xlsx"',
        })
            .send((0, statement_format_1.buildTemplateWorkbook)());
    }
    preview(userId, file, accountOverrides) {
        if (!file)
            throw new common_1.BadRequestException('No file uploaded');
        return this.statementSyncService.preview(userId, file, parseOverrides(accountOverrides));
    }
    listUploads(userId) {
        return this.statementUploadsService.list(userId);
    }
    extractUpload(userId, file, passwords, reread) {
        if (!file)
            throw new common_1.BadRequestException('No file uploaded');
        return this.statementUploadsService.extract(userId, file, parsePasswords(passwords), reread === 'true');
    }
    removeUpload(userId, id) {
        return this.statementUploadsService.remove(userId, id);
    }
    async apply(userId, dto) {
        const monitor = await this.jobMonitorService.createJob(entities_1.JobKind.TRANSACTION_IMPORT, userId, {
            source: 'statement_sync',
            label: dto.label,
        });
        const job = await this.queue.add('apply', { userId, dto }, { jobId: monitor.id });
        return { jobId: String(job.id) };
    }
    async applyStatus(userId, jobId) {
        const job = await this.queue.getJob(jobId);
        if (!job || job.data?.userId !== userId)
            throw new common_1.NotFoundException('Job not found');
        return {
            status: await job.getState(),
            progress: job.progress(),
            result: job.returnvalue ?? null,
            failedReason: job.failedReason ?? null,
        };
    }
};
exports.StatementSyncController = StatementSyncController;
__decorate([
    (0, common_1.Get)('kit'),
    (0, swagger_1.ApiOperation)({ summary: 'AI prompt (personalised with the user’s accounts) and JSON template' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], StatementSyncController.prototype, "getKit", null);
__decorate([
    (0, common_1.Get)('template.xlsx'),
    (0, swagger_1.ApiOperation)({ summary: 'Download the Excel template' }),
    __param(0, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], StatementSyncController.prototype, "downloadTemplate", null);
__decorate([
    (0, common_1.Post)('preview'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', { limits: { fileSize: MAX_FILE_BYTES } })),
    (0, swagger_1.ApiOperation)({ summary: 'Parse a statement file and match it against existing transactions' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.UploadedFile)()),
    __param(2, (0, common_1.Body)('accountOverrides')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String]),
    __metadata("design:returntype", void 0)
], StatementSyncController.prototype, "preview", null);
__decorate([
    (0, common_1.Get)('uploads'),
    (0, swagger_1.ApiOperation)({ summary: 'Files read by "Upload files", newest first, with their extraction' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], StatementSyncController.prototype, "listUploads", null);
__decorate([
    (0, common_1.Post)('uploads'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, throttler_1.Throttle)({ default: { ttl: 60000, limit: 30 } }),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', { limits: { fileSize: MAX_UPLOAD_BYTES } })),
    (0, swagger_1.ApiOperation)({
        summary: 'Read a statement/invoice (PDF, image, JSON/Excel/CSV) into the statement format',
    }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.UploadedFile)()),
    __param(2, (0, common_1.Body)('passwords')),
    __param(3, (0, common_1.Body)('reread')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String, String]),
    __metadata("design:returntype", void 0)
], StatementSyncController.prototype, "extractUpload", null);
__decorate([
    (0, common_1.Delete)('uploads/:id'),
    (0, common_1.HttpCode)(common_1.HttpStatus.NO_CONTENT),
    (0, swagger_1.ApiOperation)({ summary: 'Remove a file from the upload history' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], StatementSyncController.prototype, "removeUpload", null);
__decorate([
    (0, common_1.Post)('apply'),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({
        summary: 'Queue the creates, updates and deletes chosen in the review (a background job)',
    }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, apply_statement_sync_dto_1.ApplyStatementSyncDto]),
    __metadata("design:returntype", Promise)
], StatementSyncController.prototype, "apply", null);
__decorate([
    (0, common_1.Get)('apply/:jobId'),
    (0, swagger_1.ApiOperation)({ summary: 'Progress, then result, of a queued statement sync' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('jobId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], StatementSyncController.prototype, "applyStatus", null);
exports.StatementSyncController = StatementSyncController = __decorate([
    (0, swagger_1.ApiTags)('Statement Sync'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('statement-sync'),
    __param(3, (0, bull_1.InjectQueue)(statement_sync_processor_1.STATEMENT_SYNC_QUEUE)),
    __metadata("design:paramtypes", [statement_sync_service_1.StatementSyncService,
        statement_uploads_service_1.StatementUploadsService,
        job_monitor_service_1.JobMonitorService, Object])
], StatementSyncController);
function parseOverrides(raw) {
    if (!raw)
        return {};
    try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            return Object.fromEntries(Object.entries(parsed).filter(([, v]) => typeof v === 'string'));
        }
    }
    catch {
    }
    throw new common_1.BadRequestException('accountOverrides must be a JSON object');
}
function parsePasswords(raw) {
    if (!raw)
        return [];
    try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
            return parsed.filter((p) => typeof p === 'string' && !!p).slice(0, 20);
        }
    }
    catch {
    }
    throw new common_1.BadRequestException('passwords must be a JSON array of strings');
}
