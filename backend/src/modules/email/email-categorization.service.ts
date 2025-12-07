import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from '@database/entities';

@Injectable()
export class EmailCategorizationService {
  private readonly logger = new Logger(EmailCategorizationService.name);

  // Merchant to category mapping
  private readonly merchantCategoryMap: Record<string, string> = {
    // Food & Dining
    'zomato': 'food_delivery',
    'swiggy': 'food_delivery',
    'uber eats': 'food_delivery',
    'doordash': 'food_delivery',
    'grubhub': 'food_delivery',
    'dominos': 'food_delivery',
    'pizza hut': 'food_delivery',
    'mcdonald': 'food_delivery',
    'kfc': 'food_delivery',
    'starbucks': 'coffee',
    'dunkin': 'coffee',
    'cafe': 'coffee',

    // Shopping
    'amazon': 'shopping',
    'flipkart': 'shopping',
    'ebay': 'shopping',
    'walmart': 'shopping',
    'target': 'shopping',
    'myntra': 'shopping',
    'ajio': 'shopping',
    'nykaa': 'shopping',

    // Transportation
    'uber': 'transportation',
    'lyft': 'transportation',
    'ola': 'transportation',
    'rapido': 'transportation',
    'gas': 'fuel',
    'petrol': 'fuel',
    'shell': 'fuel',
    'bp': 'fuel',

    // Entertainment
    'netflix': 'entertainment',
    'spotify': 'entertainment',
    'amazon prime': 'entertainment',
    'disney': 'entertainment',
    'youtube': 'entertainment',
    'apple music': 'entertainment',
    'hotstar': 'entertainment',

    // Utilities & Bills
    'electricity': 'utilities',
    'water': 'utilities',
    'internet': 'utilities',
    'mobile': 'utilities',
    'phone': 'utilities',
    'airtel': 'utilities',
    'jio': 'utilities',
    'vodafone': 'utilities',

    // Health
    'pharmacy': 'health',
    'hospital': 'health',
    'doctor': 'health',
    'medical': 'health',
    'apollo': 'health',
    'gym': 'fitness',
    'fitness': 'fitness',

    // Travel
    'flight': 'travel',
    'hotel': 'travel',
    'airbnb': 'travel',
    'booking.com': 'travel',
    'makemytrip': 'travel',
    'goibibo': 'travel',
    'cleartrip': 'travel',

    // Income
    'salary': 'salary',
    'payroll': 'salary',
    'freelance': 'freelance',
    'refund': 'refund',
    'cashback': 'cashback',
  };

  // Keyword to category mapping
  private readonly keywordCategoryMap: Record<string, string> = {
    // Food & Dining
    'restaurant': 'dining',
    'food': 'groceries',
    'grocery': 'groceries',
    'supermarket': 'groceries',
    'meal': 'dining',
    'lunch': 'dining',
    'dinner': 'dining',
    'breakfast': 'dining',

    // Shopping
    'purchase': 'shopping',
    'order': 'shopping',
    'product': 'shopping',
    'item': 'shopping',

    // Transportation
    'ride': 'transportation',
    'trip': 'transportation',
    'taxi': 'transportation',
    'cab': 'transportation',
    'bus': 'transportation',
    'train': 'transportation',
    'metro': 'transportation',

    // Utilities
    'bill': 'utilities',
    'payment': 'bills',
    'recharge': 'utilities',

    // Entertainment
    'subscription': 'subscriptions',
    'movie': 'entertainment',
    'ticket': 'entertainment',

    // Income
    'deposit': 'income',
    'credit': 'income',
    'received': 'income',
    'transfer from': 'income',
  };

  // Category name normalizations
  private readonly categoryNameMap: Record<string, string[]> = {
    'Food & Dining': ['food_delivery', 'dining', 'restaurant'],
    'Groceries': ['groceries', 'supermarket'],
    'Shopping': ['shopping', 'online shopping'],
    'Transportation': ['transportation', 'uber', 'taxi', 'cab'],
    'Fuel': ['fuel', 'gas', 'petrol'],
    'Entertainment': ['entertainment', 'subscriptions', 'streaming'],
    'Utilities': ['utilities', 'bills'],
    'Health & Fitness': ['health', 'fitness', 'medical', 'pharmacy'],
    'Travel': ['travel', 'flight', 'hotel'],
    'Salary': ['salary', 'income', 'payroll'],
    'Coffee & Snacks': ['coffee', 'snacks'],
  };

  constructor(
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
  ) {}

  /**
   * Auto-categorize a transaction based on merchant and keywords
   */
  async categorizeTransaction(
    userId: string,
    merchant: string | undefined,
    description: string,
    amount: number,
    type: 'income' | 'expense',
  ): Promise<{ categoryId: string | null; confidence: number }> {
    try {
      // Fetch user's categories
      const categories = await this.categoryRepository.find({
        where: { userId },
      });

      if (categories.length === 0) {
        this.logger.debug('No categories found for user');
        return { categoryId: null, confidence: 0 };
      }

      // Try merchant-based categorization first
      if (merchant) {
        const merchantMatch = this.findCategoryByMerchant(merchant, categories);
        if (merchantMatch) {
          return { categoryId: merchantMatch.id, confidence: 0.9 };
        }
      }

      // Try keyword-based categorization
      const keywordMatch = this.findCategoryByKeywords(
        description,
        categories,
      );
      if (keywordMatch) {
        return { categoryId: keywordMatch.id, confidence: 0.75 };
      }

      // Try amount-based heuristics for common patterns
      const amountMatch = this.findCategoryByAmount(
        amount,
        type,
        description,
        categories,
      );
      if (amountMatch) {
        return { categoryId: amountMatch.id, confidence: 0.6 };
      }

      this.logger.debug(
        `No category match found for merchant: ${merchant}, description: ${description}`,
      );
      return { categoryId: null, confidence: 0 };
    } catch (error) {
      this.logger.error('Failed to categorize transaction', error.stack);
      return { categoryId: null, confidence: 0 };
    }
  }

  /**
   * Find category by merchant name
   */
  private findCategoryByMerchant(
    merchant: string,
    categories: Category[],
  ): Category | null {
    const normalizedMerchant = merchant.toLowerCase().trim();

    // Check direct merchant mapping
    for (const [merchantKey, categoryTag] of Object.entries(
      this.merchantCategoryMap,
    )) {
      if (normalizedMerchant.includes(merchantKey.toLowerCase())) {
        // Find matching category
        const category = this.findCategoryByTag(categoryTag, categories);
        if (category) {
          this.logger.debug(
            `Matched merchant "${merchant}" to category "${category.name}"`,
          );
          return category;
        }
      }
    }

    return null;
  }

  /**
   * Find category by keywords in description
   */
  private findCategoryByKeywords(
    description: string,
    categories: Category[],
  ): Category | null {
    const normalizedDescription = description.toLowerCase().trim();

    // Check keyword mapping
    for (const [keyword, categoryTag] of Object.entries(
      this.keywordCategoryMap,
    )) {
      if (normalizedDescription.includes(keyword.toLowerCase())) {
        const category = this.findCategoryByTag(categoryTag, categories);
        if (category) {
          this.logger.debug(
            `Matched keyword "${keyword}" in description to category "${category.name}"`,
          );
          return category;
        }
      }
    }

    return null;
  }

  /**
   * Find category by amount patterns (heuristic)
   */
  private findCategoryByAmount(
    amount: number,
    type: 'income' | 'expense',
    description: string,
    categories: Category[],
  ): Category | null {
    // Large income amounts likely salary
    if (type === 'income' && amount > 10000) {
      const category = this.findCategoryByTag('salary', categories);
      if (category) {
        this.logger.debug(
          `Matched large income amount to salary category`,
        );
        return category;
      }
    }

    // Small amounts with food keywords
    if (type === 'expense' && amount < 500 && description.toLowerCase().includes('food')) {
      const category = this.findCategoryByTag('food_delivery', categories);
      if (category) {
        return category;
      }
    }

    return null;
  }

  /**
   * Find category by tag/keyword
   */
  private findCategoryByTag(
    tag: string,
    categories: Category[],
  ): Category | null {
    // First try exact name match
    const exactMatch = categories.find(
      (c) => c.name.toLowerCase() === tag.toLowerCase(),
    );
    if (exactMatch) return exactMatch;

    // Try normalized name mapping
    for (const [categoryName, tags] of Object.entries(
      this.categoryNameMap,
    )) {
      if (tags.some((t) => t.toLowerCase() === tag.toLowerCase())) {
        const category = categories.find(
          (c) =>
            c.name.toLowerCase() === categoryName.toLowerCase() ||
            tags.some((t) => c.name.toLowerCase().includes(t.toLowerCase())),
        );
        if (category) return category;
      }
    }

    // Try partial name match
    const partialMatch = categories.find((c) =>
      c.name.toLowerCase().includes(tag.toLowerCase()),
    );
    if (partialMatch) return partialMatch;

    return null;
  }

  /**
   * Bulk categorize transactions
   */
  async bulkCategorizeTransactions(
    userId: string,
    transactions: Array<{
      merchant?: string;
      description: string;
      amount: number;
      type: 'income' | 'expense';
    }>,
  ): Promise<
    Array<{ categoryId: string | null; confidence: number }>
  > {
    const results = [];

    for (const tx of transactions) {
      const result = await this.categorizeTransaction(
        userId,
        tx.merchant,
        tx.description,
        tx.amount,
        tx.type,
      );
      results.push(result);
    }

    return results;
  }
}
