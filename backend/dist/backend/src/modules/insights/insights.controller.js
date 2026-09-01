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
exports.InsightsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const insights_service_1 = require("./insights.service");
const insights_options_dto_1 = require("./dto/insights-options.dto");
let InsightsController = class InsightsController {
    constructor(insightsService) {
        this.insightsService = insightsService;
    }
    async getAllInsights(req, options) {
        return this.insightsService.generateInsights(req.user.userId, options);
    }
    async getSpendingInsights(req, options) {
        const endDate = options.endDate ? new Date(options.endDate) : new Date();
        const startDate = options.startDate
            ? new Date(options.startDate)
            : new Date(new Date().setMonth(endDate.getMonth() - 1));
        const insights = await this.insightsService.getSpendingInsights(req.user.userId, startDate, endDate);
        return {
            insights,
            count: insights.length,
            period: {
                startDate: startDate.toISOString().split('T')[0],
                endDate: endDate.toISOString().split('T')[0],
            },
        };
    }
    async getBudgetInsights(req) {
        const insights = await this.insightsService.getBudgetInsights(req.user.userId);
        return {
            insights,
            count: insights.length,
        };
    }
    async getSavingsOpportunities(req, options) {
        const endDate = options.endDate ? new Date(options.endDate) : new Date();
        const startDate = options.startDate
            ? new Date(options.startDate)
            : new Date(new Date().setMonth(endDate.getMonth() - 1));
        const [insights, opportunities] = await Promise.all([
            this.insightsService.getSavingsInsights(req.user.userId, startDate, endDate),
            this.insightsService.getSavingsOpportunities(req.user.userId, startDate, endDate),
        ]);
        return {
            insights,
            opportunities,
            totalPotentialSavings: opportunities.reduce((sum, opp) => sum + opp.potentialSavings, 0),
            count: {
                insights: insights.length,
                opportunities: opportunities.length,
            },
        };
    }
    async getAnomalies(req, options) {
        const endDate = options.endDate ? new Date(options.endDate) : new Date();
        const startDate = options.startDate
            ? new Date(options.startDate)
            : new Date(new Date().setMonth(endDate.getMonth() - 1));
        const insights = await this.insightsService.getAnomalyDetection(req.user.userId, startDate, endDate);
        return {
            anomalies: insights,
            count: insights.length,
            period: {
                startDate: startDate.toISOString().split('T')[0],
                endDate: endDate.toISOString().split('T')[0],
            },
        };
    }
    async getCategoryTrends(req) {
        const [trends, insights] = await Promise.all([
            this.insightsService.getCategoryTrends(req.user.userId),
            this.insightsService.getCategoryTrendsInsights(req.user.userId),
        ]);
        return {
            trends,
            insights,
            count: {
                trends: trends.length,
                insights: insights.length,
            },
        };
    }
    async getFinancialHealth(req) {
        return this.insightsService.getFinancialHealth(req.user.userId);
    }
    async getPredictions(req) {
        return this.insightsService.getPredictions(req.user.userId);
    }
    async generateInsights(req, options) {
        await this.insightsService.invalidateCache(req.user.userId);
        return this.insightsService.generateInsights(req.user.userId, options);
    }
};
exports.InsightsController = InsightsController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get all insights for the user' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Returns comprehensive financial insights',
    }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, insights_options_dto_1.InsightsOptionsDto]),
    __metadata("design:returntype", Promise)
], InsightsController.prototype, "getAllInsights", null);
__decorate([
    (0, common_1.Get)('spending'),
    (0, swagger_1.ApiOperation)({ summary: 'Get spending pattern insights' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Returns spending pattern insights',
    }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, insights_options_dto_1.InsightsOptionsDto]),
    __metadata("design:returntype", Promise)
], InsightsController.prototype, "getSpendingInsights", null);
__decorate([
    (0, common_1.Get)('budget'),
    (0, swagger_1.ApiOperation)({ summary: 'Get budget performance insights' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Returns budget performance insights',
    }),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], InsightsController.prototype, "getBudgetInsights", null);
__decorate([
    (0, common_1.Get)('savings'),
    (0, swagger_1.ApiOperation)({ summary: 'Get savings opportunities' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Returns savings opportunities and insights',
    }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, insights_options_dto_1.InsightsOptionsDto]),
    __metadata("design:returntype", Promise)
], InsightsController.prototype, "getSavingsOpportunities", null);
__decorate([
    (0, common_1.Get)('anomalies'),
    (0, swagger_1.ApiOperation)({ summary: 'Get anomaly detections and unusual patterns' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Returns detected anomalies',
    }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, insights_options_dto_1.InsightsOptionsDto]),
    __metadata("design:returntype", Promise)
], InsightsController.prototype, "getAnomalies", null);
__decorate([
    (0, common_1.Get)('trends'),
    (0, swagger_1.ApiOperation)({ summary: 'Get category-wise spending trends' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Returns category spending trends',
    }),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], InsightsController.prototype, "getCategoryTrends", null);
__decorate([
    (0, common_1.Get)('health'),
    (0, swagger_1.ApiOperation)({ summary: 'Get financial health score and breakdown' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Returns financial health score with detailed breakdown',
    }),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], InsightsController.prototype, "getFinancialHealth", null);
__decorate([
    (0, common_1.Get)('predictions'),
    (0, swagger_1.ApiOperation)({ summary: 'Get future spending predictions' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Returns predictions for next month expenses and savings',
    }),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], InsightsController.prototype, "getPredictions", null);
__decorate([
    (0, common_1.Post)('generate'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({ summary: 'Trigger manual insight generation' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Generates fresh insights and clears cache',
    }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, insights_options_dto_1.InsightsOptionsDto]),
    __metadata("design:returntype", Promise)
], InsightsController.prototype, "generateInsights", null);
exports.InsightsController = InsightsController = __decorate([
    (0, swagger_1.ApiTags)('insights'),
    (0, common_1.Controller)('insights'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [insights_service_1.InsightsService])
], InsightsController);
//# sourceMappingURL=insights.controller.js.map