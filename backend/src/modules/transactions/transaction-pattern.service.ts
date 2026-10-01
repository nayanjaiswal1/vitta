import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransactionPattern, Transaction, TransactionType } from '@database/entities';
import { Cron, CronExpression } from '@nestjs/schedule';

export interface TransactionSuggestion {
  patternId: string;
  description: string;
  merchantName?: string;
  type: TransactionType;
  categoryId?: string;
  accountId?: string;
  tagIds?: string[];
  amount?: number;
  location?: string;
  notes?: string;
  confidence: number;
  matchCount: number;
  lastUsedAt: Date | null;
}

@Injectable()
export class TransactionPatternService {
  private readonly logger = new Logger(TransactionPatternService.name);

  constructor(
    @InjectRepository(TransactionPattern)
    private patternRepository: Repository<TransactionPattern>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
  ) {}

  async getSuggestions(
    userId: string,
    description: string,
    limit: number = 5,
  ): Promise<TransactionSuggestion[]> {
    if (!description || description.length < 2) return [];

    const patterns = await this.patternRepository
      .createQueryBuilder('pattern')
      .where('pattern.userId = :userId', { userId })
      .andWhere(
        '(LOWER(pattern.description) LIKE :desc OR LOWER(pattern.merchantName) LIKE :desc)',
        { desc: `%${description.toLowerCase()}%` },
      )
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
        type: (pattern.suggestedType as TransactionType) ?? TransactionType.EXPENSE,
        categoryId: pattern.suggestedCategoryId ?? undefined,
        accountId: pattern.suggestedAccountId ?? undefined,
        tagIds: pattern.suggestedTagIds ?? [],
        amount:
          pattern.lastAmount != null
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

  async learnFromTransaction(transaction: Transaction): Promise<void> {
    if (!transaction.description) return;

    const userId = transaction.userId;
    const keywords = this.extractKeywords(transaction.description.toLowerCase());
    const merchantName =
      transaction.merchantName ?? this.extractMerchantName(transaction.description);

    const pattern = await this.findMatchingPattern(userId, transaction.description, merchantName);

    if (pattern) {
      await this.updatePattern(pattern, transaction);
    } else {
      await this.createPattern(userId, transaction, keywords, merchantName);
    }
  }

  async markPatternUsed(patternId: string, userId: string): Promise<void> {
    const pattern = await this.patternRepository.findOne({ where: { id: patternId, userId } });

    if (pattern) {
      pattern.matchCount += 1;
      pattern.lastUsedAt = new Date();
      pattern.confidence = String(Math.min(100, Number(pattern.confidence) + 5));
      await this.patternRepository.save(pattern);
    }
  }

  async disablePattern(patternId: string, userId: string): Promise<void> {
    await this.patternRepository.update({ id: patternId, userId }, { isActive: false });
  }

  async getUserPatterns(userId: string, activeOnly: boolean = true): Promise<TransactionPattern[]> {
    const where: any = { userId };
    if (activeOnly) where.isActive = true;

    return this.patternRepository.find({
      where,
      order: { matchCount: 'DESC', lastUsedAt: 'DESC' },
    });
  }

  async deletePattern(patternId: string, userId: string): Promise<void> {
    await this.patternRepository.delete({ id: patternId, userId });
  }

  private async findMatchingPattern(
    userId: string,
    description: string,
    merchantName?: string,
  ): Promise<TransactionPattern | null> {
    if (merchantName) {
      const merchantPattern = await this.patternRepository.findOne({
        where: { userId, merchantName },
      });
      if (merchantPattern) return merchantPattern;
    }

    const patterns = await this.patternRepository.find({ where: { userId, isActive: true } });
    const descLower = description.toLowerCase();

    for (const pattern of patterns) {
      const patternDesc = pattern.description?.toLowerCase() ?? '';
      const similarity = this.calculateSimilarity(descLower, patternDesc);
      if (similarity > 0.7) return pattern;
    }

    return null;
  }

  private async createPattern(
    userId: string,
    transaction: Transaction,
    keywords: string[],
    merchantName?: string,
  ): Promise<void> {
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

  private async updatePattern(
    pattern: TransactionPattern,
    transaction: Transaction,
  ): Promise<void> {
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
    } else if (transaction.categoryId) {
      pattern.suggestedCategoryId = transaction.categoryId;
    }

    if (transaction.accountId === pattern.suggestedAccountId) {
      pattern.confidence = String(Math.min(100, Number(pattern.confidence) + 2));
    }

    await this.patternRepository.save(pattern);
    this.logger.log(`Updated pattern for: ${transaction.description}`);
  }

  private extractKeywords(text: string): string[] {
    const stopWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for'];
    const words = text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter((word) => word.length > 2 && !stopWords.includes(word));
    return [...new Set(words)];
  }

  private extractMerchantName(description: string): string | undefined {
    const match = description.match(/^([A-Za-z0-9\s&'-]+?)(?:\s*[-–—|]\s*|\s*\d{2,})/);
    if (match) return match[1].trim();

    const words = description.split(/\s+/);
    if (words.length >= 2) return words.slice(0, Math.min(3, words.length)).join(' ');
    return undefined;
  }

  private calculateRelevance(input: string, pattern: TransactionPattern): number {
    let score = 0;
    const patternDesc = pattern.description?.toLowerCase() ?? '';

    if (patternDesc === input) return 50;

    if (pattern.merchantName && input.includes(pattern.merchantName.toLowerCase())) score += 30;

    const inputKeywords = this.extractKeywords(input);
    const matchingKeywords = inputKeywords.filter((kw) => pattern.keywords?.includes(kw));
    score += matchingKeywords.length * 5;

    if (patternDesc.includes(input)) score += 20;
    else if (input.includes(patternDesc)) score += 15;

    return Math.min(50, score);
  }

  private calculateSimilarity(str1: string, str2: string): number {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    if (longer.length === 0) return 1.0;
    return (longer.length - this.levenshteinDistance(longer, shorter)) / longer.length;
  }

  private levenshteinDistance(str1: string, str2: string): number {
    const matrix: number[][] = [];

    for (let i = 0; i <= str2.length; i++) matrix[i] = [i];
    for (let j = 0; j <= str1.length; j++) matrix[0][j] = j;

    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1,
          );
        }
      }
    }

    return matrix[str2.length][str1.length];
  }

  @Cron(CronExpression.EVERY_WEEK)
  async cleanupOldPatterns(): Promise<void> {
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
}
