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
exports.AiCategorizationFeedbackService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const FeedbackType = entities_1.AICategorizationFeedbackKind;
let AiCategorizationFeedbackService = class AiCategorizationFeedbackService {
    constructor(feedbackRepository) {
        this.feedbackRepository = feedbackRepository;
    }
    async submitFeedback(userId, dto) {
        const feedback = this.feedbackRepository.create({
            userId,
            transactionId: dto.transactionId,
            suggestedCategoryId: dto.suggestedCategoryId || undefined,
            acceptedCategoryId: dto.correctCategoryId,
            kind: dto.kind,
            confidence: dto.originalConfidence !== undefined ? dto.originalConfidence : undefined,
            notes: dto.alternativeSuggestions ? JSON.stringify(dto.alternativeSuggestions) : undefined,
        });
        return this.feedbackRepository.save(feedback);
    }
    async getUserFeedback(userId, limit = 100) {
        return this.feedbackRepository.find({
            where: { userId },
            relations: ['suggestedCategory', 'acceptedCategory'],
            order: { createdAt: 'DESC' },
            take: limit,
        });
    }
    async getFeedbackStats(userId) {
        const allFeedback = await this.feedbackRepository.find({
            where: { userId },
        });
        const total = allFeedback.length;
        const accepted = allFeedback.filter((f) => f.kind === FeedbackType.ACCEPT).length;
        const rejected = allFeedback.filter((f) => f.kind === FeedbackType.REJECT).length;
        const corrected = allFeedback.filter((f) => f.kind === FeedbackType.CORRECT).length;
        const accuracy = total > 0 ? Math.round((accepted / total) * 100) : 0;
        const categoryAccuracy = new Map();
        for (const feedback of allFeedback) {
            const categoryId = feedback.suggestedCategoryId;
            if (!categoryId)
                continue;
            if (!categoryAccuracy.has(categoryId)) {
                categoryAccuracy.set(categoryId, { correct: 0, total: 0 });
            }
            const stats = categoryAccuracy.get(categoryId);
            stats.total++;
            if (feedback.kind === FeedbackType.ACCEPT) {
                stats.correct++;
            }
        }
        const categoryStats = Array.from(categoryAccuracy.entries()).map(([categoryId, stats]) => ({
            categoryId,
            accuracy: Math.round((stats.correct / stats.total) * 100),
            totalSuggestions: stats.total,
        }));
        return {
            total,
            accepted,
            rejected,
            corrected,
            accuracy,
            categoryStats: categoryStats.sort((a, b) => b.accuracy - a.accuracy),
        };
    }
    async getCategorizationPatterns(userId) {
        const feedback = await this.feedbackRepository.find({
            where: { userId },
            relations: ['acceptedCategory', 'transaction'],
        });
        const patterns = new Map();
        for (const item of feedback) {
            if (!item.acceptedCategoryId)
                continue;
            const txDescription = item.transaction?.description ?? '';
            const words = txDescription
                .toLowerCase()
                .split(/\s+/)
                .filter((w) => w.length > 3);
            for (const word of words) {
                if (!patterns.has(word)) {
                    patterns.set(word, new Map());
                }
                const categoryMap = patterns.get(word);
                const count = categoryMap.get(item.acceptedCategoryId) || 0;
                categoryMap.set(item.acceptedCategoryId, count + 1);
            }
        }
        const patternArray = [];
        for (const [keyword, categoryMap] of patterns.entries()) {
            const categories = Array.from(categoryMap.entries())
                .map(([categoryId, count]) => ({ categoryId, count }))
                .sort((a, b) => b.count - a.count);
            if (categories.length > 0 && categories[0].count >= 2) {
                patternArray.push({
                    keyword,
                    mostLikelyCategory: categories[0].categoryId,
                    occurrences: categories[0].count,
                    alternatives: categories.slice(1, 3),
                });
            }
        }
        return patternArray.sort((a, b) => b.occurrences - a.occurrences);
    }
};
exports.AiCategorizationFeedbackService = AiCategorizationFeedbackService;
exports.AiCategorizationFeedbackService = AiCategorizationFeedbackService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.AiCategorizationFeedback)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], AiCategorizationFeedbackService);
//# sourceMappingURL=ai-categorization-feedback.service.js.map