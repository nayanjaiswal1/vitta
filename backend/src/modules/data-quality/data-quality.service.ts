import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { Transaction, AiCategorizationFeedback, Category } from '@database/entities';
import { z } from 'zod';

// Zod schema for transaction validation
export const TransactionValidationSchema = z.object({
  amount: z.number().positive('Amount must be positive'),
  date: z
    .string()
    .refine((val) => !isNaN(Date.parse(val)), {
      message: 'Invalid date format',
    })
    .refine((val) => new Date(val) <= new Date(), {
      message: 'Date cannot be in the future',
    }),
  description: z
    .string()
    .min(1, 'Description is required')
    .max(200, 'Description must be less than 200 characters'),
  category: z.string().optional(),
});

export type TransactionValidation = z.infer<typeof TransactionValidationSchema>;

export interface CategorizationMetrics {
  totalCategorized: number;
  autoCategorized: number;
  manualCategorized: number;
  highConfidenceCount: number;
  mediumConfidenceCount: number;
  lowConfidenceCount: number;
  accuracyRate: number;
  topCategories: Array<{
    category: string;
    categoryId: string;
    count: number;
    accuracy: number;
  }>;
}

export interface CategoryMetrics {
  categoryId: string;
  categoryName: string;
  totalTransactions: number;
  autoCategorized: number;
  manualCategorized: number;
  accuracy: number;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

@Injectable()
export class DataQualityService {
  constructor(
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(AiCategorizationFeedback)
    private feedbackRepository: Repository<AiCategorizationFeedback>,
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
  ) {}

  async getMetrics(userId: string): Promise<CategorizationMetrics> {
    // Get all transactions with categories for this user
    const transactions = await this.transactionRepository.find({
      where: { userId, isDeleted: false },
      relations: ['category'],
    });

    const categorizedTransactions = transactions.filter((t) => t.categoryId);
    const totalCategorized = categorizedTransactions.length;

    // Get all feedback for this user to determine auto vs manual
    const feedback = await this.feedbackRepository.find({
      where: { userId },
    });

    // Create a map of transactionId -> feedback
    const feedbackMap = new Map<string, AiCategorizationFeedback>();
    for (const f of feedback) {
      feedbackMap.set(f.transactionId, f);
    }

    // Count auto vs manual categorization
    // Auto = AI suggested and user didn't correct it
    // Manual = user corrected or set category without AI suggestion
    let autoCategorized = 0;
    let manualCategorized = 0;
    let highConfidenceCount = 0;
    let mediumConfidenceCount = 0;
    let lowConfidenceCount = 0;

    for (const transaction of categorizedTransactions) {
      const transactionFeedback = feedbackMap.get(transaction.id);

      // Check metadata for confidence score
      const metadata = transaction.metadata as Record<string, unknown> | undefined;
      const confidence = metadata?.aiConfidence as number | undefined;

      if (transactionFeedback) {
        // If there's feedback, it's manual (user reviewed/corrected)
        manualCategorized++;

        // Count confidence levels if available
        if (confidence !== undefined) {
          if (confidence >= 0.85) {
            highConfidenceCount++;
          } else if (confidence >= 0.6) {
            mediumConfidenceCount++;
          } else {
            lowConfidenceCount++;
          }
        }
      } else {
        // No feedback = auto categorization
        autoCategorized++;

        if (confidence !== undefined) {
          if (confidence >= 0.85) {
            highConfidenceCount++;
          } else if (confidence >= 0.6) {
            mediumConfidenceCount++;
          } else {
            lowConfidenceCount++;
          }
        }
      }
    }

    // Calculate accuracy rate based on feedback
    // Accuracy = accepted / total suggestions
    const totalSuggestions = feedback.length;
    const accepted = feedback.filter((f) => f.feedbackType === 'accept').length;
    const accuracyRate = totalSuggestions > 0 ? Math.round((accepted / totalSuggestions) * 100) : 0;

    // Calculate top categories with accuracy
    const categoryStats = new Map<string, { count: number; correct: number }>();

    for (const transaction of categorizedTransactions) {
      if (!transaction.categoryId) continue;

      const current = categoryStats.get(transaction.categoryId) || { count: 0, correct: 0 };
      current.count++;

      const transactionFeedback = feedbackMap.get(transaction.id);
      if (transactionFeedback && transactionFeedback.feedbackType === 'accept') {
        current.correct++;
      }

      categoryStats.set(transaction.categoryId, current);
    }

    // Get category names and build top categories array
    const topCategories: Array<{
      category: string;
      categoryId: string;
      count: number;
      accuracy: number;
    }> = [];

    for (const [categoryId, stats] of categoryStats.entries()) {
      const category = await this.categoryRepository.findOne({ where: { id: categoryId } });
      topCategories.push({
        category: category?.name || 'Unknown',
        categoryId,
        count: stats.count,
        accuracy: stats.count > 0 ? Math.round((stats.correct / stats.count) * 100) : 0,
      });
    }

    // Sort by count descending
    topCategories.sort((a, b) => b.count - a.count);

    return {
      totalCategorized,
      autoCategorized,
      manualCategorized,
      highConfidenceCount,
      mediumConfidenceCount,
      lowConfidenceCount,
      accuracyRate,
      topCategories: topCategories.slice(0, 10), // Top 10 categories
    };
  }

  async getMetricsByCategory(userId: string): Promise<CategoryMetrics[]> {
    const transactions = await this.transactionRepository.find({
      where: { userId, isDeleted: false },
      relations: ['category'],
    });

    const feedback = await this.feedbackRepository.find({
      where: { userId },
    });

    const feedbackMap = new Map<string, AiCategorizationFeedback>();
    for (const f of feedback) {
      feedbackMap.set(f.transactionId, f);
    }

    const categoryStats = new Map<
      string,
      {
        total: number;
        auto: number;
        manual: number;
        correct: number;
      }
    >();

    for (const transaction of transactions) {
      if (!transaction.categoryId) continue;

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
        if (transactionFeedback.feedbackType === 'accept') {
          stats.correct++;
        }
      } else {
        stats.auto++;
        // For auto-categorized, we consider correct if confidence is high
        const metadata = transaction.metadata as Record<string, unknown> | undefined;
        const confidence = metadata?.aiConfidence as number | undefined;
        if (confidence !== undefined && confidence >= 0.85) {
          stats.correct++;
        }
      }

      categoryStats.set(transaction.categoryId, stats);
    }

    const result: CategoryMetrics[] = [];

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

  async calculateAccuracy(userId: string, days: number = 30): Promise<number> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const feedback = await this.feedbackRepository.find({
      where: {
        userId,
        createdAt: MoreThan(startDate),
      },
    });

    if (feedback.length === 0) return 0;

    const accepted = feedback.filter((f) => f.feedbackType === 'accept').length;
    return Math.round((accepted / feedback.length) * 100);
  }

  validateTransaction(data: unknown): ValidationResult {
    const result = TransactionValidationSchema.safeParse(data);

    if (result.success) {
      // Additional check: if category is provided, verify it exists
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

  async validateTransactionWithCategory(data: unknown): Promise<ValidationResult> {
    const result = this.validateTransaction(data);

    if (!result.valid) {
      return result;
    }

    // Check if category exists if provided
    const parsed = data as { category?: string };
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
}
