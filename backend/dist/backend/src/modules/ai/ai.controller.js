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
exports.AiController = void 0;
const throttler_1 = require("@nestjs/throttler");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const ai_service_1 = require("./ai.service");
const ai_categorization_feedback_service_1 = require("./ai-categorization-feedback.service");
const ai_dto_1 = require("./dto/ai.dto");
const ai_config_dto_1 = require("./dto/ai-config.dto");
const ai_provider_service_1 = require("./ai-provider.service");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
let AiController = class AiController {
    constructor(aiService, feedbackService, aiProviderService) {
        this.aiService = aiService;
        this.feedbackService = feedbackService;
        this.aiProviderService = aiProviderService;
    }
    autoCategorize(userId, dto) {
        return this.aiService.autoCategorize(userId, dto);
    }
    async autoCategorBulk(userId, dto) {
        const results = await Promise.all(dto.transactions.map(async (tx) => {
            try {
                const result = await this.aiService.autoCategorize(userId, tx);
                return { success: true, ...result };
            }
            catch (error) {
                return { success: false, error: error.message };
            }
        }));
        return { results };
    }
    parseReceipt(dto) {
        return this.aiService.parseReceipt(dto);
    }
    detectDuplicates(userId, dto) {
        return this.aiService.detectDuplicates(userId, dto);
    }
    runBulkEdit(userId, dto) {
        return this.aiService.runBulkEditPrompt(userId, dto.prompt);
    }
    generateInsights(userId, dto) {
        return this.aiService.generateInsights(userId, dto);
    }
    processQuery(userId, dto) {
        return this.aiService.processNaturalLanguageQuery(userId, dto);
    }
    getSmartSuggestions(userId, dto) {
        return this.aiService.getSmartSuggestions(userId, dto.limit || 3);
    }
    generateBudget(userId, dto) {
        return this.aiService.generateBudget(userId, dto);
    }
    submitCategorizationFeedback(userId, dto) {
        return this.feedbackService.submitFeedback(userId, dto);
    }
    getCategorizationFeedback(userId, limit) {
        return this.feedbackService.getUserFeedback(userId, limit);
    }
    getFeedbackStats(userId) {
        return this.feedbackService.getFeedbackStats(userId);
    }
    getCategorizationPatterns(userId) {
        return this.feedbackService.getCategorizationPatterns(userId);
    }
    getUserAiConfig(userId) {
        return this.aiProviderService.getOrCreateUserConfig(userId);
    }
    async createOrUpdateAiConfig(userId, dto) {
        return this.aiProviderService.updateConfig(userId, dto);
    }
    updateAiConfig(userId, dto) {
        return this.aiProviderService.updateConfig(userId, dto);
    }
    testAiConfig(userId) {
        return this.aiProviderService.testConfiguration(userId);
    }
    async getAvailableModels(userId) {
        const models = await this.aiProviderService.getAvailableModels(userId);
        return { models };
    }
};
exports.AiController = AiController;
__decorate([
    (0, common_1.Post)('categorize'),
    (0, swagger_1.ApiOperation)({ summary: 'Auto-categorize transaction using AI' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns suggested category' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'AI service unavailable or error' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, ai_dto_1.AutoCategorizeDto]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "autoCategorize", null);
__decorate([
    (0, common_1.Post)('categorize-bulk'),
    (0, swagger_1.ApiOperation)({ summary: 'Auto-categorize multiple transactions using AI' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns suggested categories for all transactions' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'AI service unavailable or error' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], AiController.prototype, "autoCategorBulk", null);
__decorate([
    (0, common_1.Post)('parse-receipt'),
    (0, swagger_1.ApiOperation)({ summary: 'Parse receipt and extract transaction details' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns extracted transaction data' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Parsing failed' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ai_dto_1.ParseReceiptDto]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "parseReceipt", null);
__decorate([
    (0, common_1.Get)('detect-duplicates'),
    (0, swagger_1.ApiOperation)({ summary: 'Detect duplicate transactions with multi-factor matching' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Returns grouped potential duplicates with confidence scores',
    }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, ai_dto_1.DetectDuplicatesDto]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "detectDuplicates", null);
__decorate([
    (0, common_1.Post)('bulk-edit'),
    (0, throttler_1.Throttle)({ default: { ttl: 60000, limit: 10 } }),
    (0, swagger_1.ApiOperation)({ summary: 'Run the AI bulk-edit prompt in-app; returns the raw JSON reply' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, ai_dto_1.BulkEditPromptDto]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "runBulkEdit", null);
__decorate([
    (0, common_1.Post)('insights'),
    (0, swagger_1.ApiOperation)({ summary: 'Generate AI-powered financial insights' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns personalized insights and recommendations' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, ai_dto_1.GenerateInsightsDto]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "generateInsights", null);
__decorate([
    (0, common_1.Post)('query'),
    (0, swagger_1.ApiOperation)({ summary: 'Ask natural language question about finances' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns AI-generated answer' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, ai_dto_1.NaturalLanguageQueryDto]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "processQuery", null);
__decorate([
    (0, common_1.Get)('suggestions'),
    (0, swagger_1.ApiOperation)({ summary: 'Get smart saving and budgeting suggestions' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns AI-generated suggestions' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, ai_dto_1.SmartSuggestionsDto]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "getSmartSuggestions", null);
__decorate([
    (0, common_1.Post)('generate-budget'),
    (0, swagger_1.ApiOperation)({ summary: 'Generate AI-powered budget distribution with auto-tagging' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Returns personalized budget plan with categories and tags',
    }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'AI service unavailable or invalid input' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, ai_dto_1.GenerateBudgetDto]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "generateBudget", null);
__decorate([
    (0, common_1.Post)('categorize/feedback'),
    (0, swagger_1.ApiOperation)({ summary: 'Submit feedback on AI categorization' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Feedback recorded successfully' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "submitCategorizationFeedback", null);
__decorate([
    (0, common_1.Get)('categorize/feedback'),
    (0, swagger_1.ApiOperation)({ summary: 'Get user categorization feedback history' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns feedback history' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Number]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "getCategorizationFeedback", null);
__decorate([
    (0, common_1.Get)('categorize/feedback/stats'),
    (0, swagger_1.ApiOperation)({ summary: 'Get categorization accuracy statistics' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns accuracy stats' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "getFeedbackStats", null);
__decorate([
    (0, common_1.Get)('categorize/patterns'),
    (0, swagger_1.ApiOperation)({ summary: 'Get learned categorization patterns from feedback' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns categorization patterns' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "getCategorizationPatterns", null);
__decorate([
    (0, common_1.Get)('config'),
    (0, swagger_1.ApiOperation)({ summary: 'Get user AI configuration' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns user AI configuration' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "getUserAiConfig", null);
__decorate([
    (0, common_1.Post)('config'),
    (0, swagger_1.ApiOperation)({ summary: 'Create or update user AI configuration' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'AI configuration created/updated' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, ai_config_dto_1.CreateAiConfigDto]),
    __metadata("design:returntype", Promise)
], AiController.prototype, "createOrUpdateAiConfig", null);
__decorate([
    (0, common_1.Patch)('config'),
    (0, swagger_1.ApiOperation)({ summary: 'Update user AI configuration' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'AI configuration updated' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, ai_config_dto_1.UpdateAiConfigDto]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "updateAiConfig", null);
__decorate([
    (0, common_1.Post)('config/test'),
    (0, swagger_1.ApiOperation)({ summary: 'Test AI configuration' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns test results' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "testAiConfig", null);
__decorate([
    (0, common_1.Get)('config/models'),
    (0, swagger_1.ApiOperation)({ summary: 'Get available models for configured provider' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns list of available models' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AiController.prototype, "getAvailableModels", null);
exports.AiController = AiController = __decorate([
    (0, swagger_1.ApiTags)('AI'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('ai'),
    __metadata("design:paramtypes", [ai_service_1.AiService,
        ai_categorization_feedback_service_1.AiCategorizationFeedbackService,
        ai_provider_service_1.AiProviderService])
], AiController);
