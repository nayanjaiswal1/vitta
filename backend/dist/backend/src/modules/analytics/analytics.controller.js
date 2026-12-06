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
exports.AnalyticsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const analytics_service_1 = require("./analytics.service");
const analytics_dto_1 = require("./dto/analytics.dto");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
let AnalyticsController = class AnalyticsController {
    constructor(analyticsService) {
        this.analyticsService = analyticsService;
    }
    getOverview(userId, queryDto) {
        return this.analyticsService.getFinancialOverview(userId, queryDto);
    }
    getSalaryFlow(userId, { month, accountId }) {
        return this.analyticsService.getSalaryFlow(userId, month, accountId);
    }
    getRepeatPurchases(userId) {
        return this.analyticsService.getRepeatPurchases(userId);
    }
    getAnalyticsSummary(userId, queryDto) {
        return this.analyticsService.getAnalyticsSummary(userId, queryDto);
    }
    getSpendingByCategory(userId, queryDto) {
        return this.analyticsService.getSpendingByCategory(userId, queryDto);
    }
    getIncomeByCategory(userId, queryDto) {
        return this.analyticsService.getIncomeByCategory(userId, queryDto);
    }
    getMonthlyTrends(userId, months) {
        return this.analyticsService.getMonthlyTrends(userId, months ? Number(months) : 12);
    }
    getCategoryTrends(userId, categoryId, months) {
        return this.analyticsService.getCategoryTrends(userId, categoryId, months ? Number(months) : 6);
    }
    getAccountTrends(userId, accountId, months) {
        return this.analyticsService.getAccountTrends(userId, accountId, months ? Number(months) : 12);
    }
    getComparison(userId, queryDto) {
        return this.analyticsService.getComparison(userId, queryDto);
    }
    getNetWorth(userId, months) {
        return this.analyticsService.getNetWorth(userId, months ? Number(months) : 12);
    }
};
exports.AnalyticsController = AnalyticsController;
__decorate([
    (0, common_1.Get)('overview'),
    (0, swagger_1.ApiOperation)({ summary: 'Get comprehensive financial overview with period comparisons' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns complete financial summary with trends' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, analytics_dto_1.DateRangeQueryDto]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getOverview", null);
__decorate([
    (0, common_1.Get)('salary-flow'),
    (0, swagger_1.ApiOperation)({
        summary: "Where a month's salary went: transfers to other accounts, spending, investing, what's left",
    }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, analytics_dto_1.SalaryFlowQueryDto]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getSalaryFlow", null);
__decorate([
    (0, common_1.Get)('repeat-purchases'),
    (0, swagger_1.ApiOperation)({ summary: 'Items bought again and again, with when each is next needed' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getRepeatPurchases", null);
__decorate([
    (0, common_1.Get)('summary'),
    (0, swagger_1.ApiOperation)({ summary: 'Get unified analytics summary (KPIs, trends, category breakdown)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns all analytics data in single response' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, analytics_dto_1.DateRangeQueryDto]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getAnalyticsSummary", null);
__decorate([
    (0, common_1.Get)('spending/by-category'),
    (0, swagger_1.ApiOperation)({ summary: 'Get spending breakdown by category' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Returns spending grouped by categories with percentages',
    }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, analytics_dto_1.DateRangeQueryDto]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getSpendingByCategory", null);
__decorate([
    (0, common_1.Get)('income/by-category'),
    (0, swagger_1.ApiOperation)({ summary: 'Get income breakdown by category' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns income grouped by categories' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, analytics_dto_1.DateRangeQueryDto]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getIncomeByCategory", null);
__decorate([
    (0, common_1.Get)('trends/monthly'),
    (0, swagger_1.ApiOperation)({ summary: 'Get monthly income/expense trends' }),
    (0, swagger_1.ApiQuery)({ name: 'months', type: Number, required: false, example: 12 }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns monthly trends for the past N months' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)('months')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Number]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getMonthlyTrends", null);
__decorate([
    (0, common_1.Get)('trends/category/:categoryId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get spending trends for a specific category' }),
    (0, swagger_1.ApiQuery)({ name: 'months', type: Number, required: false, example: 6 }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns category spending trends over time' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('categoryId')),
    __param(2, (0, common_1.Query)('months')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Number]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getCategoryTrends", null);
__decorate([
    (0, common_1.Get)('trends/account/:accountId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get account balance trends' }),
    (0, swagger_1.ApiQuery)({ name: 'months', type: Number, required: false, example: 12 }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns account balance history' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('accountId')),
    __param(2, (0, common_1.Query)('months')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Number]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getAccountTrends", null);
__decorate([
    (0, common_1.Get)('comparison'),
    (0, swagger_1.ApiOperation)({ summary: 'Compare current period with previous period' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns period-over-period comparison' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, analytics_dto_1.DateRangeQueryDto]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getComparison", null);
__decorate([
    (0, common_1.Get)('net-worth'),
    (0, swagger_1.ApiOperation)({ summary: 'Get net worth over time' }),
    (0, swagger_1.ApiQuery)({ name: 'months', type: Number, required: false, example: 12 }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns net worth history and trends' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)('months')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Number]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getNetWorth", null);
exports.AnalyticsController = AnalyticsController = __decorate([
    (0, swagger_1.ApiTags)('Analytics'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('analytics'),
    __metadata("design:paramtypes", [analytics_service_1.AnalyticsService])
], AnalyticsController);
