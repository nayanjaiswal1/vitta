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
exports.FileUploadController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const platform_express_1 = require("@nestjs/platform-express");
const transactions_service_1 = require("../transactions.service");
const jwt_auth_guard_1 = require("../../../common/guards/jwt-auth.guard");
const current_user_decorator_1 = require("../../../common/decorators/current-user.decorator");
const ownership_decorator_1 = require("../../../common/decorators/ownership.decorator");
const entities_1 = require("../../../database/entities");
let FileUploadController = class FileUploadController {
    constructor(transactionsService) {
        this.transactionsService = transactionsService;
    }
    uploadFile(id, userId, files) {
        if (!files?.length) {
            throw new common_1.BadRequestException('No attachment files were uploaded');
        }
        return this.transactionsService.addAttachments(id, userId, files);
    }
    uploadMultiple(id, userId, files) {
        if (!files?.length) {
            throw new common_1.BadRequestException('No attachment files were uploaded');
        }
        return this.transactionsService.addAttachments(id, userId, files);
    }
    getFiles(id, userId) {
        return this.transactionsService.getAttachments(id, userId);
    }
    getFile(id, fileId, userId) {
        return this.transactionsService.getAttachment(id, fileId, userId);
    }
    deleteFile(id, fileId, userId) {
        return this.transactionsService.deleteAttachment(id, fileId, userId);
    }
    async downloadFile(id, fileId, userId, res) {
        const attachment = await this.transactionsService.getAttachmentUrl(id, fileId, userId);
        if (!attachment) {
            throw new common_1.BadRequestException('Attachment not found');
        }
        if (attachment.url) {
            return res.redirect(attachment.url);
        }
        return res.json({
            success: true,
            fileName: attachment.fileName,
            mimeType: attachment.mimeType,
            message: 'File download not implemented - URL redirect only',
        });
    }
};
exports.FileUploadController = FileUploadController;
__decorate([
    (0, common_1.Post)(':id/attachments'),
    (0, ownership_decorator_1.Ownership)(entities_1.Transaction),
    (0, common_1.UseInterceptors)((0, platform_express_1.FilesInterceptor)('files', 5)),
    (0, swagger_1.ApiOperation)({ summary: 'Upload attachments for a transaction' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.UploadedFiles)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Array]),
    __metadata("design:returntype", void 0)
], FileUploadController.prototype, "uploadFile", null);
__decorate([
    (0, common_1.Post)(':id/attachments/multiple'),
    (0, ownership_decorator_1.Ownership)(entities_1.Transaction),
    (0, common_1.UseInterceptors)((0, platform_express_1.FilesInterceptor)('files', 10)),
    (0, swagger_1.ApiOperation)({ summary: 'Upload multiple attachments for a transaction' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.UploadedFiles)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Array]),
    __metadata("design:returntype", void 0)
], FileUploadController.prototype, "uploadMultiple", null);
__decorate([
    (0, common_1.Get)(':id/attachments'),
    (0, ownership_decorator_1.Ownership)(entities_1.Transaction),
    (0, swagger_1.ApiOperation)({ summary: 'Get all attachments for a transaction' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], FileUploadController.prototype, "getFiles", null);
__decorate([
    (0, common_1.Get)(':id/attachments/:fileId'),
    (0, ownership_decorator_1.Ownership)(entities_1.Transaction),
    (0, swagger_1.ApiOperation)({ summary: 'Get a specific attachment for a transaction' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('fileId')),
    __param(2, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], FileUploadController.prototype, "getFile", null);
__decorate([
    (0, common_1.Delete)(':id/attachments/:fileId'),
    (0, ownership_decorator_1.Ownership)(entities_1.Transaction),
    (0, swagger_1.ApiOperation)({ summary: 'Delete a specific attachment from a transaction' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('fileId')),
    __param(2, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], FileUploadController.prototype, "deleteFile", null);
__decorate([
    (0, common_1.Get)(':id/attachments/:fileId/download'),
    (0, ownership_decorator_1.Ownership)(entities_1.Transaction),
    (0, swagger_1.ApiOperation)({ summary: 'Download a specific attachment from a transaction' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('fileId')),
    __param(2, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(3, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, Object]),
    __metadata("design:returntype", Promise)
], FileUploadController.prototype, "downloadFile", null);
exports.FileUploadController = FileUploadController = __decorate([
    (0, swagger_1.ApiTags)('File Upload'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('transactions'),
    __metadata("design:paramtypes", [transactions_service_1.TransactionsService])
], FileUploadController);
//# sourceMappingURL=file-upload.controller.js.map