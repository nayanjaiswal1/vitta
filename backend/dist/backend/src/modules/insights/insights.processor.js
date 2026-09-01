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
var InsightsProcessor_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.InsightsProcessor = void 0;
const bull_1 = require("@nestjs/bull");
const common_1 = require("@nestjs/common");
const insights_service_1 = require("./insights.service");
const insights_options_dto_1 = require("./dto/insights-options.dto");
const notifications_service_1 = require("../notifications/notifications.service");
const entities_1 = require("../../database/entities");
let InsightsProcessor = InsightsProcessor_1 = class InsightsProcessor {
    constructor(insightsService, notificationsService) {
        this.insightsService = insightsService;
        this.notificationsService = notificationsService;
        this.logger = new common_1.Logger(InsightsProcessor_1.name);
    }
    async handleDailyInsights(job) {
        this.logger.log(`Processing daily insights for user: ${job.data.userId}`);
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 1);
        try {
            const insights = await this.insightsService.generateInsights(job.data.userId, {
                startDate: startDate.toISOString(),
                endDate: endDate.toISOString(),
                types: [insights_options_dto_1.InsightType.SPENDING, insights_options_dto_1.InsightType.BUDGET, insights_options_dto_1.InsightType.ANOMALY],
                useAI: true,
            });
            const importantInsights = insights.insights.filter((i) => i.severity === 'warning' || i.severity === 'error');
            if (importantInsights.length > 0 && job.data.notifyUser !== false) {
                this.logger.log(`Found ${importantInsights.length} important insights for user ${job.data.userId}`);
                try {
                    await this.notificationsService.create(job.data.userId, {
                        type: entities_1.NotificationKind.AI_INSIGHT,
                        title: 'Important Financial Alerts',
                        message: `We found ${importantInsights.length} important insight${importantInsights.length > 1 ? 's' : ''} that need your attention`,
                        data: {
                            insightCount: importantInsights.length,
                            insights: importantInsights.map((i) => ({
                                type: i.type,
                                message: i.description,
                                severity: i.severity,
                            })),
                            period: {
                                startDate: startDate.toISOString(),
                                endDate: endDate.toISOString(),
                            },
                        },
                    });
                    this.logger.log(`Notification sent for ${importantInsights.length} insights`);
                }
                catch (error) {
                    this.logger.error(`Failed to create insight notification: ${error.message}`);
                }
            }
            return {
                success: true,
                insightsGenerated: insights.insights.length,
                importantInsights: importantInsights.length,
            };
        }
        catch (error) {
            this.logger.error(`Failed to generate daily insights for user ${job.data.userId}`, error.stack);
            throw error;
        }
    }
    async handleWeeklyInsights(job) {
        this.logger.log(`Processing weekly insights for user: ${job.data.userId}`);
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 7);
        try {
            const insights = await this.insightsService.generateInsights(job.data.userId, {
                startDate: startDate.toISOString(),
                endDate: endDate.toISOString(),
                types: [
                    insights_options_dto_1.InsightType.SPENDING,
                    insights_options_dto_1.InsightType.BUDGET,
                    insights_options_dto_1.InsightType.SAVINGS,
                    insights_options_dto_1.InsightType.TREND,
                    insights_options_dto_1.InsightType.ANOMALY,
                ],
                useAI: true,
            });
            this.logger.log(`Generated ${insights.insights.length} weekly insights for user ${job.data.userId}`);
            return {
                success: true,
                insightsGenerated: insights.insights.length,
            };
        }
        catch (error) {
            this.logger.error(`Failed to generate weekly insights for user ${job.data.userId}`, error.stack);
            throw error;
        }
    }
    async handleMonthlyInsights(job) {
        this.logger.log(`Processing monthly insights for user: ${job.data.userId}`);
        const endDate = new Date();
        const startDate = new Date();
        startDate.setMonth(startDate.getMonth() - 1);
        try {
            const insights = await this.insightsService.generateInsights(job.data.userId, {
                startDate: startDate.toISOString(),
                endDate: endDate.toISOString(),
                types: Object.values(insights_options_dto_1.InsightType),
                useAI: true,
                includePredictions: true,
            });
            this.logger.log(`Generated ${insights.insights.length} monthly insights for user ${job.data.userId}`);
            const healthScore = await this.insightsService.getFinancialHealth(job.data.userId);
            this.logger.log(`Financial health score for user ${job.data.userId}: ${healthScore.score}/100 (${healthScore.status})`);
            return {
                success: true,
                insightsGenerated: insights.insights.length,
                healthScore: healthScore.score,
                healthStatus: healthScore.status,
            };
        }
        catch (error) {
            this.logger.error(`Failed to generate monthly insights for user ${job.data.userId}`, error.stack);
            throw error;
        }
    }
    onActive(job) {
        this.logger.debug(`Processing job ${job.id} of type ${job.name} for user ${job.data.userId}`);
    }
    onComplete(job, result) {
        this.logger.log(`Completed job ${job.id} of type ${job.name} for user ${job.data.userId}`);
        this.logger.debug(`Result: ${JSON.stringify(result)}`);
    }
    onError(job, error) {
        this.logger.error(`Failed job ${job.id} of type ${job.name} for user ${job.data.userId}`, error.stack);
    }
};
exports.InsightsProcessor = InsightsProcessor;
__decorate([
    (0, bull_1.Process)('generate-daily-insights'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], InsightsProcessor.prototype, "handleDailyInsights", null);
__decorate([
    (0, bull_1.Process)('generate-weekly-insights'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], InsightsProcessor.prototype, "handleWeeklyInsights", null);
__decorate([
    (0, bull_1.Process)('generate-monthly-insights'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], InsightsProcessor.prototype, "handleMonthlyInsights", null);
__decorate([
    (0, bull_1.OnQueueActive)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], InsightsProcessor.prototype, "onActive", null);
__decorate([
    (0, bull_1.OnQueueCompleted)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], InsightsProcessor.prototype, "onComplete", null);
__decorate([
    (0, bull_1.OnQueueFailed)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], InsightsProcessor.prototype, "onError", null);
exports.InsightsProcessor = InsightsProcessor = InsightsProcessor_1 = __decorate([
    (0, bull_1.Processor)('insights'),
    __param(1, (0, common_1.Inject)((0, common_1.forwardRef)(() => notifications_service_1.NotificationsService))),
    __metadata("design:paramtypes", [insights_service_1.InsightsService,
        notifications_service_1.NotificationsService])
], InsightsProcessor);
//# sourceMappingURL=insights.processor.js.map