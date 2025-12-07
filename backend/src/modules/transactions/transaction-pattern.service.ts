import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, In } from 'typeorm';
import { TransactionPattern, Transaction, TransactionType } from '@database/entities';
import { Cron, CronExpression } from '@nestjs/schedule';

interface TransactionSuggestion {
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
  usageCount: number;
  lastUsedAt: Date;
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

  /**
   * Get transaction suggestions based on description input
   */
  async getSuggestions(
    userId: string,
    description: string,
    limit: number = 5,
  ): Promise<TransactionSuggestion[]> {
    if (!description || description.length < 2) {
      return [];
    }

    // Split description into keywords
    const keywords = this.extractKeywords(description.toLowerCase());

    // Find patterns that match keywords
    const patterns = await this.patternRepository
      .createQueryBuilder('pattern')
      .where('pattern.userId = :userId', { userId })
      .andWhere('pattern.isActive = :isActive', { isActive: true })
      .andWhere(
        '(LOWER(pattern.description) LIKE :desc OR LOWER(pattern.merchantName) LIKE :desc)',
        { desc: `%${description.toLowerCase()}%` },
      )
      .orderBy('pattern.usageCount', 'DESC')
      .addOrderBy('pattern.confidence', 'DESC')
      .addOrderBy('pattern.lastUsedAt', 'DESC')
      .take(limit)
      .getMany();

    // Calculate relevance score and map to suggestions
    return patterns.map((pattern) => {
      const relevanceScore = this.calculateRelevance(description.toLowerCase(), pattern);

      return {
        patternId: pattern.id,
        description: pattern.description,
        merchantName: pattern.merchantName,
        type: pattern.suggestedType,
        categoryId: pattern.suggestedCategoryId,
        accountId: pattern.suggestedAccountId,
        tagIds: pattern.suggestedTagIds || [],
        amount: pattern.lastAmount || pattern.averageAmount,
        location: pattern.suggestedLocation,
        notes: pattern.suggestedNotes,
        confidence: Math.min(100, pattern.confidence + relevanceScore),
        usageCount: pattern.usageCount,
        lastUsedAt: pattern.lastUsedAt,
      };
    });
  }

  /**
   * Learn from a newly created transaction
   */
  async learnFromTransaction(transaction: Transaction): Promise<void> {
    if (!transaction.description || transaction.source === 'file_import') {
      return; // Skip if no description or imported from file (bulk import)
    }

    const userId = transaction.userId;
    const keywords = this.extractKeywords(transaction.description.toLowerCase());
    const merchantName = this.extractMerchantName(transaction.description);

    // Look for existing pattern
    let pattern = await this.findMatchingPattern(userId, transaction.description, merchantName);

    if (pattern) {
      // Update existing pattern
      await this.updatePattern(pattern, transaction);
    } else {
      // Create new pattern
      await this.createPattern(userId, transaction, keywords, merchantName);
    }
  }

  /**
   * Mark a pattern as used (when user accepts suggestion)
   */
  async markPatternUsed(patternId: string, userId: string): Promise<void> {
    const pattern = await this.patternRepository.findOne({
      where: { id: patternId, userId },
    });

    if (pattern) {
      pattern.usageCount += 1;
      pattern.lastUsedAt = new Date();
      pattern.confidence = Math.min(100, pattern.confidence + 5); // Increase confidence
      await this.patternRepository.save(pattern);
    }
  }

  /**
   * Disable a pattern (when user doesn't want suggestions)
   */
  async disablePattern(patternId: string, userId: string): Promise<void> {
    await this.patternRepository.update(
      { id: patternId, userId },
      { isActive: false },
    );
  }

  /**
   * Get all patterns for a user
   */
  async getUserPatterns(userId: string, activeOnly: boolean = true): Promise<TransactionPattern[]> {
    const where: any = { userId };
    if (activeOnly) {
      where.isActive = true;
    }

    return this.patternRepository.find({
      where,
      order: { usageCount: 'DESC', lastUsedAt: 'DESC' },
    });
  }

  /**
   * Delete a pattern
   */
  async deletePattern(patternId: string, userId: string): Promise<void> {
    await this.patternRepository.delete({ id: patternId, userId });
  }

  /**
   * Find matching pattern for a transaction
   */
  private async findMatchingPattern(
    userId: string,
    description: string,
    merchantName?: string,
  ): Promise<TransactionPattern | null> {
    // Try exact merchant match first
    if (merchantName) {
      const merchantPattern = await this.patternRepository.findOne({
        where: {
          userId,
          merchantName,
          isActive: true,
        },
      });

      if (merchantPattern) {
        return merchantPattern;
      }
    }

    // Try description similarity
    const patterns = await this.patternRepository.find({
      where: { userId, isActive: true },
    });

    const descLower = description.toLowerCase();
    for (const pattern of patterns) {
      const similarity = this.calculateSimilarity(
        descLower,
        pattern.description.toLowerCase(),
      );

      if (similarity > 0.7) {
        return pattern;
      }
    }

    return null;
  }

  /**
   * Create new pattern from transaction
   */
  private async createPattern(
    userId: string,
    transaction: Transaction,
    keywords: string[],
    merchantName?: string,
  ): Promise<void> {
    const pattern = this.patternRepository.create({
      userId,
      description: transaction.description,
      merchantName,
      keywords,
      suggestedType: transaction.type,
      suggestedCategoryId: transaction.categoryId,
      suggestedAccountId: transaction.accountId,
      suggestedTagIds: transaction.tags?.map((t) => t.id) || [],
      averageAmount: transaction.amount,
      lastAmount: transaction.amount,
      suggestedLocation: transaction.location,
      suggestedNotes: transaction.notes,
      usageCount: 1,
      lastUsedAt: new Date(),
      firstUsedAt: new Date(),
      confidence: 50,
      isAutoLearned: true,
      isActive: true,
    });

    await this.patternRepository.save(pattern);
    this.logger.log(`Created new pattern for: ${transaction.description}`);
  }

  /**
   * Update existing pattern with new transaction data
   */
  private async updatePattern(
    pattern: TransactionPattern,
    transaction: Transaction,
  ): Promise<void> {
    // Update average amount
    const newAverage =
      (pattern.averageAmount * pattern.usageCount + transaction.amount) /
      (pattern.usageCount + 1);

    pattern.averageAmount = newAverage;
    pattern.lastAmount = transaction.amount;
    pattern.usageCount += 1;
    pattern.lastUsedAt = new Date();

    // Update suggested values if they match (reinforce pattern)
    if (transaction.categoryId === pattern.suggestedCategoryId) {
      pattern.confidence = Math.min(100, pattern.confidence + 3);
    } else if (transaction.categoryId) {
      // Different category, keep most recent
      pattern.suggestedCategoryId = transaction.categoryId;
    }

    if (transaction.accountId === pattern.suggestedAccountId) {
      pattern.confidence = Math.min(100, pattern.confidence + 2);
    }

    // Update tags
    if (transaction.tags?.length) {
      pattern.suggestedTagIds = transaction.tags.map((t) => t.id);
    }

    // Update optional fields if present
    if (transaction.location) {
      pattern.suggestedLocation = transaction.location;
    }

    if (transaction.notes) {
      pattern.suggestedNotes = transaction.notes;
    }

    await this.patternRepository.save(pattern);
    this.logger.log(`Updated pattern for: ${transaction.description}`);
  }

  /**
   * Extract keywords from description
   */
  private extractKeywords(text: string): string[] {
    // Remove common words and split
    const stopWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for'];
    const words = text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter((word) => word.length > 2 && !stopWords.includes(word));

    return [...new Set(words)];
  }

  /**
   * Extract merchant name from description
   */
  private extractMerchantName(description: string): string | undefined {
    // Simple heuristic: take first few words or words before common separators
    const match = description.match(/^([A-Za-z0-9\s&'-]+?)(?:\s*[-–—|]\s*|\s*\d{2,})/);
    if (match) {
      return match[1].trim();
    }

    // If no separator, take first 3 words
    const words = description.split(/\s+/);
    if (words.length >= 2) {
      return words.slice(0, Math.min(3, words.length)).join(' ');
    }

    return undefined;
  }

  /**
   * Calculate relevance score between input and pattern
   */
  private calculateRelevance(input: string, pattern: TransactionPattern): number {
    let score = 0;

    // Exact match
    if (pattern.description.toLowerCase() === input) {
      return 50;
    }

    // Merchant name match
    if (pattern.merchantName && input.includes(pattern.merchantName.toLowerCase())) {
      score += 30;
    }

    // Keyword matches
    const inputKeywords = this.extractKeywords(input);
    const matchingKeywords = inputKeywords.filter((kw) =>
      pattern.keywords?.includes(kw),
    );
    score += matchingKeywords.length * 5;

    // Substring match
    if (pattern.description.toLowerCase().includes(input)) {
      score += 20;
    } else if (input.includes(pattern.description.toLowerCase())) {
      score += 15;
    }

    return Math.min(50, score);
  }

  /**
   * Calculate similarity between two strings (0-1)
   */
  private calculateSimilarity(str1: string, str2: string): number {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;

    if (longer.length === 0) {
      return 1.0;
    }

    const editDistance = this.levenshteinDistance(longer, shorter);
    return (longer.length - editDistance) / longer.length;
  }

  /**
   * Calculate Levenshtein distance
   */
  private levenshteinDistance(str1: string, str2: string): number {
    const matrix = [];

    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }

    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }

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

  /**
   * Periodic cleanup of low-confidence, unused patterns
   */
  @Cron(CronExpression.EVERY_WEEK)
  async cleanupOldPatterns(): Promise<void> {
    this.logger.log('Running pattern cleanup...');

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    // Delete patterns that haven't been used in 6 months and have low confidence
    const result = await this.patternRepository
      .createQueryBuilder()
      .delete()
      .where('lastUsedAt < :date', { date: sixMonthsAgo })
      .andWhere('confidence < :confidence', { confidence: 40 })
      .andWhere('usageCount < :count', { count: 3 })
      .execute();

    this.logger.log(`Cleaned up ${result.affected || 0} old patterns`);
  }
}
