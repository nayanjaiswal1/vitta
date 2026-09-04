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
exports.EmailController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const bull_1 = require("@nestjs/bull");
const email_service_1 = require("./email.service");
const email_dto_1 = require("./dto/email.dto");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const block_demo_decorator_1 = require("../../common/decorators/block-demo.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const entities_1 = require("../../database/entities");
let EmailController = class EmailController {
    constructor(emailService, emailQueue) {
        this.emailService = emailService;
        this.emailQueue = emailQueue;
    }
    getGmailAuthUrl() {
        return this.emailService.getGmailAuthUrl();
    }
    handleGmailCallback(userId, code) {
        return this.emailService.handleOAuthCallback(userId, code);
    }
    connectEmail(userId, connectDto) {
        return this.emailService.connectEmail(userId, connectDto);
    }
    getConnections(userId) {
        return this.emailService.getConnections(userId);
    }
    disconnectEmail(userId, connectionId) {
        return this.emailService.disconnectEmail(userId, connectionId);
    }
    async syncEmails(userId, syncDto) {
        const job = await this.emailQueue.add(syncDto.connectionId ? 'sync-single-connection' : 'sync-emails', { userId, connectionId: syncDto.connectionId, notifyUser: false });
        try {
            return await job.finished();
        }
        catch (error) {
            throw new common_1.BadRequestException(error.message);
        }
    }
    updatePreferences(userId, connectionId, preferencesDto) {
        return this.emailService.updatePreferences(userId, connectionId, preferencesDto);
    }
    getSyncStatus(userId, connectionId) {
        return this.emailService.getSyncStatus(userId, connectionId);
    }
    listEmails(userId, connectionId, parsingStatus, hasTransactions, limit, offset) {
        return this.emailService.listEmails(userId, {
            connectionId,
            parsingStatus,
            hasTransactions: hasTransactions === 'true',
            limit: limit ? parseInt(limit) : undefined,
            offset: offset ? parseInt(offset) : undefined,
        });
    }
    getEmail(userId, emailId) {
        return this.emailService.getEmail(userId, emailId);
    }
    reparseEmail(userId, emailId) {
        return this.emailService.reparseEmail(userId, emailId);
    }
    updateParsedData(userId, emailId, updatedData) {
        return this.emailService.updateParsedData(userId, emailId, updatedData);
    }
    deleteEmail(userId, emailId) {
        return this.emailService.deleteEmail(userId, emailId);
    }
};
exports.EmailController = EmailController;
__decorate([
    (0, common_1.Get)('gmail/auth-url'),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get Gmail OAuth authorization URL' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns OAuth URL' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], EmailController.prototype, "getGmailAuthUrl", null);
__decorate([
    (0, common_1.Post)('gmail/callback'),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiOperation)({ summary: 'Handle Gmail OAuth callback' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Gmail connection created' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)('code')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], EmailController.prototype, "handleGmailCallback", null);
__decorate([
    (0, common_1.Post)('connect'),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiOperation)({ summary: 'Connect email account' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Email connection created' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, email_dto_1.ConnectEmailDto]),
    __metadata("design:returntype", void 0)
], EmailController.prototype, "connectEmail", null);
__decorate([
    (0, common_1.Get)('connections'),
    (0, swagger_1.ApiOperation)({ summary: 'Get all email connections' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns list of email connections' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], EmailController.prototype, "getConnections", null);
__decorate([
    (0, common_1.Delete)('connections/:connectionId'),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiOperation)({ summary: 'Disconnect email account' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Email connection disconnected' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('connectionId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], EmailController.prototype, "disconnectEmail", null);
__decorate([
    (0, common_1.Post)('sync'),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiOperation)({ summary: 'Sync emails and extract transactions' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Email sync completed' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, email_dto_1.SyncEmailDto]),
    __metadata("design:returntype", Promise)
], EmailController.prototype, "syncEmails", null);
__decorate([
    (0, common_1.Patch)('connections/:connectionId/preferences'),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiOperation)({ summary: 'Update email sync preferences' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Preferences updated' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('connectionId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, email_dto_1.EmailPreferencesDto]),
    __metadata("design:returntype", void 0)
], EmailController.prototype, "updatePreferences", null);
__decorate([
    (0, common_1.Get)('connections/:connectionId/status'),
    (0, swagger_1.ApiOperation)({ summary: 'Get sync status' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns sync status' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('connectionId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], EmailController.prototype, "getSyncStatus", null);
__decorate([
    (0, common_1.Get)('messages'),
    (0, swagger_1.ApiOperation)({ summary: 'List emails with parsed data' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns list of emails with parsed transaction data' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)('connectionId')),
    __param(2, (0, common_1.Query)('parsingStatus')),
    __param(3, (0, common_1.Query)('hasTransactions')),
    __param(4, (0, common_1.Query)('limit')),
    __param(5, (0, common_1.Query)('offset')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String, String]),
    __metadata("design:returntype", void 0)
], EmailController.prototype, "listEmails", null);
__decorate([
    (0, common_1.Get)('messages/:emailId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get email details with parsed data' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns email with full details' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('emailId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], EmailController.prototype, "getEmail", null);
__decorate([
    (0, common_1.Post)('messages/:emailId/reparse'),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiOperation)({ summary: 'Retrigger parsing for a specific email' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Email reparsed successfully' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('emailId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], EmailController.prototype, "reparseEmail", null);
__decorate([
    (0, common_1.Patch)('messages/:emailId/parsed-data'),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiOperation)({ summary: 'Manually update parsed transaction data' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Parsed data updated successfully' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('emailId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], EmailController.prototype, "updateParsedData", null);
__decorate([
    (0, common_1.Delete)('messages/:emailId'),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiOperation)({ summary: 'Delete email message' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Email deleted successfully' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('emailId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], EmailController.prototype, "deleteEmail", null);
exports.EmailController = EmailController = __decorate([
    (0, swagger_1.ApiTags)('Email'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('email'),
    __param(1, (0, bull_1.InjectQueue)('email')),
    __metadata("design:paramtypes", [email_service_1.EmailService, Object])
], EmailController);
//# sourceMappingURL=email.controller.js.map