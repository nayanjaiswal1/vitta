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
exports.DataQualityService = exports.TransactionValidationSchema = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const zod_1 = require("zod");
exports.TransactionValidationSchema = zod_1.z.object({
    amount: zod_1.z.number().positive('Amount must be positive'),
    date: zod_1.z
        .string()
        .refine((val) => !isNaN(Date.parse(val)), {
        message: 'Invalid date format',
    })
        .refine((val) => new Date(val) <= new Date(), {
        message: 'Date cannot be in the future',
    }),
    description: zod_1.z
        .string()
        .min(1, 'Description is required')
        .max(200, 'Description must be less than 200 characters'),
    category: zod_1.z.string().optional(),
});
let DataQualityService = class DataQualityService {
    constructor(transactionRepository, feedbackRepository, categoryRepository) {
        this.transactionRepository = transactionRepository;
        this.feedbackRepository = feedbackRepository;
        this.categoryRepository = categoryRepository;
    }
    async getMetrics(userId) {
        const transactions = await this.transactionRepository.find({
            where: { userId },
            relations: ['category'],
        });
        const categorizedTransactions = transactions.filter((t) => t.categoryId);
        const totalCategorized = categorizedTransactions.length;
        const feedback = await this.feedbackRepository.find({
            where: { userId },
        });
        const feedbackMap = new Map();
        for (const f of feedback) {
            feedbackMap.set(f.transactionId, f);
        }
        let autoCategorized = 0;
        let manualCategorized = 0;
        let highConfidenceCount = 0;
        let mediumConfidenceCount = 0;
        let lowConfidenceCount = 0;
        for (const transaction of categorizedTransactions) {
            const transactionFeedback = feedbackMap.get(transaction.id);
            const metadata = transaction.metadata;
            const confidence = metadata?.aiConfidence;
            if (transactionFeedback) {
                manualCategorized++;
                if (confidence !== undefined) {
                    if (confidence >= 0.85) {
                        highConfidenceCount++;
                    }
                    else if (confidence >= 0.6) {
                        mediumConfidenceCount++;
                    }
                    else {
                        lowConfidenceCount++;
                    }
                }
            }
            else {
                autoCategorized++;
                if (confidence !== undefined) {
                    if (confidence >= 0.85) {
                        highConfidenceCount++;
                    }
                    else if (confidence >= 0.6) {
                        mediumConfidenceCount++;
                    }
                    else {
                        lowConfidenceCount++;
                    }
                }
            }
        }
        const totalSuggestions = feedback.length;
        const accepted = feedback.filter((f) => f.kind === 'accept').length;
        const accuracyRate = totalSuggestions > 0 ? Math.round((accepted / totalSuggestions) * 100) : 0;
        const categoryStats = new Map();
        for (const transaction of categorizedTransactions) {
            if (!transaction.categoryId)
                continue;
            const current = categoryStats.get(transaction.categoryId) || { count: 0, correct: 0 };
            current.count++;
            const transactionFeedback = feedbackMap.get(transaction.id);
            if (transactionFeedback && transactionFeedback.kind === 'accept') {
                current.correct++;
            }
            categoryStats.set(transaction.categoryId, current);
        }
        const topCategories = [];
        for (const [categoryId, stats] of categoryStats.entries()) {
            const category = await this.categoryRepository.findOne({ where: { id: categoryId } });
            topCategories.push({
                category: category?.name || 'Unknown',
                categoryId,
                count: stats.count,
                accuracy: stats.count > 0 ? Math.round((stats.correct / stats.count) * 100) : 0,
            });
        }
        topCategories.sort((a, b) => b.count - a.count);
        return {
            totalCategorized,
            autoCategorized,
            manualCategorized,
            highConfidenceCount,
            mediumConfidenceCount,
            lowConfidenceCount,
            accuracyRate,
            topCategories: topCategories.slice(0, 10),
        };
    }
    async getMetricsByCategory(userId) {
        const transactions = await this.transactionRepository.find({
            where: { userId },
            relations: ['category'],
        });
        const feedback = await this.feedbackRepository.find({
            where: { userId },
        });
        const feedbackMap = new Map();
        for (const f of feedback) {
            feedbackMap.set(f.transactionId, f);
        }
        const categoryStats = new Map();
        for (const transaction of transactions) {
            if (!transaction.categoryId)
                continue;
            const stats = categoryStats.get(transaction.categoryId) || {
                total: 0,
                auto: 0,
                manual: 0,
                correct: 0,
            };
            stats.total++;
            const transactionFeedback = feedbackMap.get(transaction.id);
            if (transactionFeedback) {
                stats.manual++;
                if (transactionFeedback.kind === 'accept') {
                    stats.correct++;
                }
            }
            else {
                stats.auto++;
                const metadata = transaction.metadata;
                const confidence = metadata?.aiConfidence;
                if (confidence !== undefined && confidence >= 0.85) {
                    stats.correct++;
                }
            }
            categoryStats.set(transaction.categoryId, stats);
        }
        const result = [];
        for (const [categoryId, stats] of categoryStats.entries()) {
            const category = await this.categoryRepository.findOne({ where: { id: categoryId } });
            result.push({
                categoryId,
                categoryName: category?.name || 'Unknown',
                totalTransactions: stats.total,
                autoCategorized: stats.auto,
                manualCategorized: stats.manual,
                accuracy: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
            });
        }
        return result.sort((a, b) => b.totalTransactions - a.totalTransactions);
    }
    async calculateAccuracy(userId, days = 30) {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);
        const feedback = await this.feedbackRepository.find({
            where: {
                userId,
                createdAt: (0, typeorm_2.MoreThan)(startDate),
            },
        });
        if (feedback.length === 0)
            return 0;
        const accepted = feedback.filter((f) => f.kind === 'accept').length;
        return Math.round((accepted / feedback.length) * 100);
    }
    validateTransaction(data) {
        const result = exports.TransactionValidationSchema.safeParse(data);
        if (result.success) {
            if (result.data.category) {
                return {
                    valid: true,
                    errors: [],
                };
            }
            return {
                valid: true,
                errors: [],
            };
        }
        const errors = result.error.errors.map((err) => {
            const path = err.path.join('.');
            return `${path ? path + ': ' : ''}${err.message}`;
        });
        return {
            valid: false,
            errors,
        };
    }
    async validateTransactionWithCategory(data) {
        const result = this.validateTransaction(data);
        if (!result.valid) {
            return result;
        }
        const parsed = data;
        if (parsed.category) {
            const category = await this.categoryRepository.findOne({
                where: { id: parsed.category },
            });
            if (!category) {
                return {
                    valid: false,
                    errors: ['Category not found'],
                };
            }
        }
        return {
            valid: true,
            errors: [],
        };
    }
};
exports.DataQualityService = DataQualityService;
exports.DataQualityService = DataQualityService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.AiCategorizationFeedback)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Category)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], DataQualityService);
//# sourceMappingURL=data-quality.service.js.map