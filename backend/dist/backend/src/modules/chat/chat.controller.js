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
exports.ChatController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const chat_service_1 = require("./chat.service");
const chat_dto_1 = require("./dto/chat.dto");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
let ChatController = class ChatController {
    constructor(chatService) {
        this.chatService = chatService;
    }
    createConversation(userId, dto) {
        return this.chatService.createConversation(userId, dto);
    }
    getConversations(userId, dto) {
        return this.chatService.getConversations(userId, dto);
    }
    getConversation(userId, conversationId) {
        return this.chatService.getConversation(userId, conversationId);
    }
    updateConversation(userId, conversationId, dto) {
        return this.chatService.updateConversation(userId, conversationId, dto);
    }
    deleteConversation(userId, conversationId) {
        return this.chatService.deleteConversation(userId, conversationId);
    }
    getConversationMessages(userId, conversationId, dto) {
        return this.chatService.getMessages(userId, conversationId, dto);
    }
    sendMessage(userId, sendDto) {
        return this.chatService.sendMessage(userId, sendDto);
    }
    async streamMessage(userId, sendDto, res) {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no');
        try {
            await this.chatService.streamMessage(userId, sendDto, res);
        }
        catch (error) {
            res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
            res.end();
        }
    }
    getConversationHistory(userId, conversationId) {
        return this.chatService.getConversationHistory(userId, conversationId);
    }
    clearConversation(userId, conversationId) {
        return this.chatService.clearConversation(userId, conversationId);
    }
    processCommand(userId, commandDto) {
        return this.chatService.processCommand(userId, commandDto);
    }
    getSuggestions(userId) {
        return this.chatService.getSuggestions(userId);
    }
    async uploadDocument(userId, file, dto) {
        if (!file) {
            throw new common_1.BadRequestException('No file uploaded');
        }
        const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
        if (!allowedMimeTypes.includes(file.mimetype)) {
            throw new common_1.BadRequestException('Invalid file type. Only JPG, PNG, and PDF files are allowed.');
        }
        const maxSize = 10 * 1024 * 1024;
        if (file.size > maxSize) {
            throw new common_1.BadRequestException('File size exceeds 10MB limit');
        }
        return this.chatService.processDocument(userId, file, dto);
    }
    confirmDocument(userId, dto) {
        return this.chatService.confirmDocumentTransaction(userId, dto);
    }
};
exports.ChatController = ChatController;
__decorate([
    (0, common_1.Post)('conversations'),
    (0, swagger_1.ApiOperation)({ summary: 'Create a new conversation' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Conversation created' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, chat_dto_1.CreateConversationDto]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "createConversation", null);
__decorate([
    (0, common_1.Get)('conversations'),
    (0, swagger_1.ApiOperation)({ summary: 'Get all conversations' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns list of conversations' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, chat_dto_1.GetConversationsDto]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "getConversations", null);
__decorate([
    (0, common_1.Get)('conversations/:conversationId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get conversation details' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns conversation details' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('conversationId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "getConversation", null);
__decorate([
    (0, common_1.Patch)('conversations/:conversationId'),
    (0, swagger_1.ApiOperation)({ summary: 'Update conversation' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Conversation updated' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('conversationId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, chat_dto_1.UpdateConversationDto]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "updateConversation", null);
__decorate([
    (0, common_1.Delete)('conversations/:conversationId'),
    (0, swagger_1.ApiOperation)({ summary: 'Delete conversation' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Conversation deleted' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('conversationId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "deleteConversation", null);
__decorate([
    (0, common_1.Get)('conversations/:conversationId/messages'),
    (0, swagger_1.ApiOperation)({ summary: 'Get conversation messages' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns conversation messages' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('conversationId')),
    __param(2, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, chat_dto_1.GetMessagesDto]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "getConversationMessages", null);
__decorate([
    (0, common_1.Post)('message'),
    (0, swagger_1.ApiOperation)({ summary: 'Send chat message' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns AI response and actions' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, chat_dto_1.SendMessageDto]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "sendMessage", null);
__decorate([
    (0, common_1.Post)('stream'),
    (0, swagger_1.ApiOperation)({ summary: 'Send chat message with streaming response' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns streaming SSE response', type: String }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, chat_dto_1.SendMessageDto, Object]),
    __metadata("design:returntype", Promise)
], ChatController.prototype, "streamMessage", null);
__decorate([
    (0, common_1.Get)('conversations/:conversationId/history'),
    (0, swagger_1.ApiOperation)({ summary: 'Get conversation history (legacy)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns conversation messages' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('conversationId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "getConversationHistory", null);
__decorate([
    (0, common_1.Delete)('conversations/:conversationId/clear'),
    (0, swagger_1.ApiOperation)({ summary: 'Clear conversation history (legacy)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Conversation cleared' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('conversationId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "clearConversation", null);
__decorate([
    (0, common_1.Post)('command'),
    (0, swagger_1.ApiOperation)({ summary: 'Execute chat command directly' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Command executed' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, chat_dto_1.ProcessCommandDto]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "processCommand", null);
__decorate([
    (0, common_1.Get)('suggestions'),
    (0, swagger_1.ApiOperation)({ summary: 'Get quick action suggestions' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns suggested commands' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "getSuggestions", null);
__decorate([
    (0, common_1.Post)('upload-document'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file')),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiOperation)({ summary: 'Upload and process invoice/receipt document' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Document processed and data extracted' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Invalid file or processing error' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.UploadedFile)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, chat_dto_1.ProcessDocumentDto]),
    __metadata("design:returntype", Promise)
], ChatController.prototype, "uploadDocument", null);
__decorate([
    (0, common_1.Post)('confirm-document'),
    (0, swagger_1.ApiOperation)({
        summary: 'Confirm a processed invoice/receipt as transaction and expense records',
    }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Document confirmed successfully' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, chat_dto_1.ConfirmProcessedDocumentDto]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "confirmDocument", null);
exports.ChatController = ChatController = __decorate([
    (0, swagger_1.ApiTags)('Chat'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('chat'),
    __metadata("design:paramtypes", [chat_service_1.ChatService])
], ChatController);
//# sourceMappingURL=chat.controller.js.map