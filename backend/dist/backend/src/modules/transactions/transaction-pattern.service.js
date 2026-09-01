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
var TransactionPatternService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionPatternService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const schedule_1 = require("@nestjs/schedule");
let TransactionPatternService = TransactionPatternService_1 = class TransactionPatternService {
    constructor(patternRepository, transactionRepository) {
        this.patternRepository = patternRepository;
        this.transactionRepository = transactionRepository;
        this.logger = new common_1.Logger(TransactionPatternService_1.name);
    }
    async getSuggestions(userId, description, limit = 5) {
        if (!description || description.length < 2)
            return [];
        const patterns = await this.patternRepository
            .createQueryBuilder('pattern')
            .where('pattern.userId = :userId', { userId })
            .andWhere('(LOWER(pattern.description) LIKE :desc OR LOWER(pattern.merchantName) LIKE :desc)', { desc: `%${description.toLowerCase()}%` })
            .orderBy('pattern.matchCount', 'DESC')
            .addOrderBy('pattern.confidence', 'DESC')
            .addOrderBy('pattern.lastUsedAt', 'DESC')
            .take(limit)
            .getMany();
        return patterns.map((pattern) => {
            const relevanceScore = this.calculateRelevance(description.toLowerCase(), pattern);
            const confidence = Number(pattern.confidence);
            return {
                patternId: pattern.id,
                description: pattern.description ?? '',
                merchantName: pattern.merchantName ?? undefined,
                type: pattern.suggestedType ?? entities_1.TransactionType.EXPENSE,
                categoryId: pattern.suggestedCategoryId ?? undefined,
                accountId: pattern.suggestedAccountId ?? undefined,
                tagIds: pattern.suggestedTagIds ?? [],
                amount: pattern.lastAmount != null
                    ? Number(pattern.lastAmount)
                    : pattern.averageAmount != null
                        ? Number(pattern.averageAmount)
                        : undefined,
                location: pattern.suggestedLocation ?? undefined,
                notes: pattern.suggestedNotes ?? undefined,
                confidence: Math.min(100, confidence + relevanceScore),
                matchCount: pattern.matchCount,
                lastUsedAt: pattern.lastUsedAt,
            };
        });
    }
    async learnFromTransaction(transaction) {
        if (!transaction.description)
            return;
        const userId = transaction.userId;
        const keywords = this.extractKeywords(transaction.description.toLowerCase());
        const merchantName = this.extractMerchantName(transaction.description);
        const pattern = await this.findMatchingPattern(userId, transaction.description, merchantName);
        if (pattern) {
            await this.updatePattern(pattern, transaction);
        }
        else {
            await this.createPattern(userId, transaction, keywords, merchantName);
        }
    }
    async markPatternUsed(patternId, userId) {
        const pattern = await this.patternRepository.findOne({ where: { id: patternId, userId } });
        if (pattern) {
            pattern.matchCount += 1;
            pattern.lastUsedAt = new Date();
            pattern.confidence = String(Math.min(100, Number(pattern.confidence) + 5));
            await this.patternRepository.save(pattern);
        }
    }
    async disablePattern(patternId, userId) {
        await this.patternRepository.update({ id: patternId, userId }, { isActive: false });
    }
    async getUserPatterns(userId, activeOnly = true) {
        const where = { userId };
        if (activeOnly)
            where.isActive = true;
        return this.patternRepository.find({
            where,
            order: { matchCount: 'DESC', lastUsedAt: 'DESC' },
        });
    }
    async deletePattern(patternId, userId) {
        await this.patternRepository.delete({ id: patternId, userId });
    }
    async findMatchingPattern(userId, description, merchantName) {
        if (merchantName) {
            const merchantPattern = await this.patternRepository.findOne({
                where: { userId, merchantName },
            });
            if (merchantPattern)
                return merchantPattern;
        }
        const patterns = await this.patternRepository.find({ where: { userId, isActive: true } });
        const descLower = description.toLowerCase();
        for (const pattern of patterns) {
            const patternDesc = pattern.description?.toLowerCase() ?? '';
            const similarity = this.calculateSimilarity(descLower, patternDesc);
            if (similarity > 0.7)
                return pattern;
        }
        return null;
    }
    async createPattern(userId, transaction, keywords, merchantName) {
        const pattern = this.patternRepository.create({
            userId,
            name: transaction.description?.substring(0, 255) ?? 'Unknown',
            description: transaction.description,
            merchantName: merchantName ?? null,
            keywords,
            suggestedType: transaction.type,
            suggestedCategoryId: transaction.categoryId ?? null,
            suggestedAccountId: transaction.accountId,
            suggestedTagIds: [],
            averageAmount: String(transaction.amount),
            lastAmount: String(transaction.amount),
            suggestedLocation: null,
            suggestedNotes: null,
            matchCount: 1,
            lastUsedAt: new Date(),
            firstUsedAt: new Date(),
            confidence: '50',
            isAutoLearned: true,
        });
        await this.patternRepository.save(pattern);
        this.logger.log(`Created new pattern for: ${transaction.description}`);
    }
    async updatePattern(pattern, transaction) {
        const avgAmount = pattern.averageAmount != null ? Number(pattern.averageAmount) : 0;
        const txAmount = Number(transaction.amount);
        const newAverage = (avgAmount * pattern.matchCount + txAmount) / (pattern.matchCount + 1);
        pattern.averageAmount = String(newAverage);
        pattern.lastAmount = String(txAmount);
        pattern.matchCount += 1;
        pattern.lastUsedAt = new Date();
        const confidence = Number(pattern.confidence);
        if (transaction.categoryId === pattern.suggestedCategoryId) {
            pattern.confidence = String(Math.min(100, confidence + 3));
        }
        else if (transaction.categoryId) {
            pattern.suggestedCategoryId = transaction.categoryId;
        }
        if (transaction.accountId === pattern.suggestedAccountId) {
            pattern.confidence = String(Math.min(100, Number(pattern.confidence) + 2));
        }
        await this.patternRepository.save(pattern);
        this.logger.log(`Updated pattern for: ${transaction.description}`);
    }
    extractKeywords(text) {
        const stopWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for'];
        const words = text
            .toLowerCase()
            .replace(/[^\w\s]/g, ' ')
            .split(/\s+/)
            .filter((word) => word.length > 2 && !stopWords.includes(word));
        return [...new Set(words)];
    }
    extractMerchantName(description) {
        const match = description.match(/^([A-Za-z0-9\s&'-]+?)(?:\s*[-–—|]\s*|\s*\d{2,})/);
        if (match)
            return match[1].trim();
        const words = description.split(/\s+/);
        if (words.length >= 2)
            return words.slice(0, Math.min(3, words.length)).join(' ');
        return undefined;
    }
    calculateRelevance(input, pattern) {
        let score = 0;
        const patternDesc = pattern.description?.toLowerCase() ?? '';
        if (patternDesc === input)
            return 50;
        if (pattern.merchantName && input.includes(pattern.merchantName.toLowerCase()))
            score += 30;
        const inputKeywords = this.extractKeywords(input);
        const matchingKeywords = inputKeywords.filter((kw) => pattern.keywords?.includes(kw));
        score += matchingKeywords.length * 5;
        if (patternDesc.includes(input))
            score += 20;
        else if (input.includes(patternDesc))
            score += 15;
        return Math.min(50, score);
    }
    calculateSimilarity(str1, str2) {
        const longer = str1.length > str2.length ? str1 : str2;
        const shorter = str1.length > str2.length ? str2 : str1;
        if (longer.length === 0)
            return 1.0;
        return (longer.length - this.levenshteinDistance(longer, shorter)) / longer.length;
    }
    levenshteinDistance(str1, str2) {
        const matrix = [];
        for (let i = 0; i <= str2.length; i++)
            matrix[i] = [i];
        for (let j = 0; j <= str1.length; j++)
            matrix[0][j] = j;
        for (let i = 1; i <= str2.length; i++) {
            for (let j = 1; j <= str1.length; j++) {
                if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                }
                else {
                    matrix[i][j] = Math.min(matrix[i - 1][j - 1] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j] + 1);
                }
            }
        }
        return matrix[str2.length][str1.length];
    }
    async cleanupOldPatterns() {
        this.logger.log('Running pattern cleanup...');
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
        const result = await this.patternRepository
            .createQueryBuilder()
            .delete()
            .where('last_used_at < :date', { date: sixMonthsAgo })
            .andWhere('confidence < :confidence', { confidence: 40 })
            .andWhere('match_count < :count', { count: 3 })
            .execute();
        this.logger.log(`Cleaned up ${result.affected ?? 0} old patterns`);
    }
};
exports.TransactionPatternService = TransactionPatternService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_WEEK),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], TransactionPatternService.prototype, "cleanupOldPatterns", null);
exports.TransactionPatternService = TransactionPatternService = TransactionPatternService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.TransactionPattern)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository])
], TransactionPatternService);
//# sourceMappingURL=transaction-pattern.service.js.map