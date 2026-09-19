import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account } from '@/database/entities/account.entity';

export interface AccountMatchResult {
  account: Account;
  confidence: number; // 0-100
  matchReason: string;
  warnings?: string[];
}

export interface AccountMismatchWarning {
  severity: 'info' | 'warning' | 'error';
  message: string;
  suggestedAccountId?: string;
  details?: Record<string, unknown>;
}

@Injectable()
export class AccountMatchingService {
  private readonly logger = new Logger(AccountMatchingService.name);

  constructor(
    @InjectRepository(Account)
    private accountRepository: Repository<Account>,
  ) {}

  /**
   * Match account based on statement data
   * Used during statement upload to verify user is uploading to correct account
   */
  async matchAccountFromStatement(
    userId: string,
    uploadedAccountId: string,
    statementData: {
      accountNumberLast4?: string;
      bankName?: string;
      accountHolderName?: string;
      ifscCode?: string;
      branchName?: string;
    },
  ): Promise<{
    isCorrectAccount: boolean;
    confidence: number;
    warnings: AccountMismatchWarning[];
    suggestedAccount?: Account;
  }> {
    const warnings: AccountMismatchWarning[] = [];

    // Get the account user is trying to upload to
    const uploadedAccount = await this.accountRepository.findOne({
      where: { id: uploadedAccountId, userId },
    });

    if (!uploadedAccount) {
      return {
        isCorrectAccount: false,
        confidence: 0,
        warnings: [
          {
            severity: 'error',
            message: 'Account not found',
          },
        ],
      };
    }

    // Find best matching account based on statement data
    const matchedAccount = await this.findBestMatchingAccount(userId, statementData);

    // If matched account is different from uploaded account, warn user
    if (matchedAccount && matchedAccount.account.id !== uploadedAccountId) {
      warnings.push({
        severity: 'warning',
        message: `This statement appears to belong to account "${matchedAccount.account.name}" (${matchedAccount.confidence}% match), but you're uploading to "${uploadedAccount.name}".`,
        suggestedAccountId: matchedAccount.account.id,
        details: {
          matchReason: matchedAccount.matchReason,
          matchedAccountNumber: matchedAccount.account.accountNumberLast4,
          statementAccountNumber: statementData.accountNumberLast4,
        },
      });

      return {
        isCorrectAccount: false,
        confidence: matchedAccount.confidence,
        warnings,
        suggestedAccount: matchedAccount.account,
      };
    }

    // Verify uploaded account matches statement data
    const verificationScore = this.verifyAccountMatch(uploadedAccount, statementData);

    if (verificationScore < 70) {
      warnings.push({
        severity: 'warning',
        message: `Account details don't match statement data (${verificationScore}% confidence). Please verify you're uploading to the correct account.`,
        details: {
          uploadedAccountNumber: uploadedAccount.accountNumberLast4,
          statementAccountNumber: statementData.accountNumberLast4,
          uploadedBankName: uploadedAccount.bankName,
          statementBankName: statementData.bankName,
        },
      });
    }

    return {
      isCorrectAccount: verificationScore >= 70,
      confidence: verificationScore,
      warnings,
    };
  }

  /**
   * Find best matching account for given statement/transaction data
   * Used for email parsing to auto-select correct account
   */
  async findBestMatchingAccount(
    userId: string,
    data: {
      accountNumberLast4?: string;
      bankName?: string;
      accountHolderName?: string;
      ifscCode?: string;
      branchName?: string;
      keywords?: string[]; // Keywords from email/statement
    },
  ): Promise<AccountMatchResult | null> {
    // Archived accounts shouldn't silently absorb new statement/email activity — matching
    // against one would resurrect it without the user ever choosing to restore it.
    const userAccounts = await this.accountRepository.find({ where: { userId, isActive: true } });

    if (userAccounts.length === 0) {
      return null;
    }

    const matches: AccountMatchResult[] = [];

    for (const account of userAccounts) {
      const matchScore = this.calculateMatchScore(account, data);

      if (matchScore.score > 0) {
        matches.push({
          account,
          confidence: matchScore.score,
          matchReason: matchScore.reason,
          warnings: matchScore.warnings,
        });
      }
    }

    // Sort by confidence descending
    matches.sort((a, b) => b.confidence - a.confidence);

    if (matches.length > 0 && matches[0].confidence >= 50) {
      this.logger.log(
        `Matched account ${matches[0].account.name} with ${matches[0].confidence}% confidence: ${matches[0].matchReason}`,
      );
      return matches[0];
    }

    return null;
  }

  /**
   * Verify if account matches statement data
   */
  private verifyAccountMatch(
    account: Account,
    statementData: {
      accountNumberLast4?: string;
      bankName?: string;
      accountHolderName?: string;
      ifscCode?: string;
      branchName?: string;
    },
  ): number {
    const matchScore = this.calculateMatchScore(account, statementData);
    return matchScore.score;
  }

  /**
   * Calculate match score between account and data
   */
  private calculateMatchScore(
    account: Account,
    data: {
      accountNumberLast4?: string;
      bankName?: string;
      accountHolderName?: string;
      ifscCode?: string;
      branchName?: string;
      keywords?: string[];
    },
  ): {
    score: number;
    reason: string;
    warnings?: string[];
  } {
    let score = 0;
    const reasons: string[] = [];
    const warnings: string[] = [];

    // 1. Account number match (highest weight: 40 points)
    if (data.accountNumberLast4 && account.accountNumberLast4) {
      const accountNumberMatch = this.compareAccountNumbers(
        account.accountNumberLast4,
        data.accountNumberLast4,
      );

      if (accountNumberMatch === 'exact') {
        score += 40;
        reasons.push('Exact account number match');
      } else if (accountNumberMatch === 'partial') {
        score += 25;
        reasons.push('Partial account number match (last 4 digits)');
      }

      // Check alternate account numbers
      if (account.alternateAccountNumbers) {
        for (const altNumber of account.alternateAccountNumbers) {
          const altMatch = this.compareAccountNumbers(altNumber, data.accountNumberLast4);
          if (altMatch === 'exact') {
            score += 35;
            reasons.push('Matched alternate account number');
            break;
          }
        }
      }
    }

    // 2. Bank name match (30 points)
    if (data.bankName && account.bankName) {
      const bankNameMatch = this.compareBankNames(account.bankName, data.bankName);

      if (bankNameMatch >= 0.9) {
        score += 30;
        reasons.push('Exact bank name match');
      } else if (bankNameMatch >= 0.7) {
        score += 20;
        reasons.push('Partial bank name match');
      } else if (bankNameMatch >= 0.5) {
        score += 10;
        reasons.push('Fuzzy bank name match');
      }

      // Check alternate bank names
      if (account.alternateBankNames) {
        for (const altBank of account.alternateBankNames) {
          const altMatch = this.compareBankNames(altBank, data.bankName);
          if (altMatch >= 0.8) {
            score += 25;
            reasons.push(`Matched alternate bank name: ${altBank}`);
            break;
          }
        }
      }
    }

    // 3. IFSC Code match (20 points)
    // TODO: ifscCode moved from statementMetadata to Account entity directly
    if (data.ifscCode && account.ifscCode) {
      if (data.ifscCode === account.ifscCode) {
        score += 20;
        reasons.push('IFSC code match');
      }
    }

    // 4. Account holder name match (10 points)
    // TODO: accountHolderName not in AccountStatementMetadata; skip
    if (data.accountHolderName && (account as any).accountHolderName) {
      const nameMatch = this.compareNames(
        (account as any).accountHolderName,
        data.accountHolderName,
      );

      if (nameMatch >= 0.8) {
        score += 10;
        reasons.push('Account holder name match');
      } else if (nameMatch >= 0.6) {
        score += 5;
        reasons.push('Partial account holder name match');
      }
    }

    // 5. Keywords match (bonus 10 points)
    if (data.keywords && account.matchingKeywords) {
      const keywordMatches = data.keywords.filter((kw) =>
        account.matchingKeywords?.some((accKw) => accKw.toLowerCase() === kw.toLowerCase()),
      );

      if (keywordMatches.length > 0) {
        const keywordScore = Math.min(10, keywordMatches.length * 3);
        score += keywordScore;
        reasons.push(`Matched ${keywordMatches.length} keywords`);
      }
    }

    // 6. Branch name match (bonus 5 points)
    if (data.branchName && account.statementMetadata?.branchName) {
      const branchMatch = this.compareStrings(
        account.statementMetadata.branchName,
        data.branchName,
      );

      if (branchMatch >= 0.8) {
        score += 5;
        reasons.push('Branch name match');
      }
    }

    // Generate warnings for low confidence matches
    if (score < 50 && score > 0) {
      warnings.push('Low confidence match - please verify account details');
    }

    return {
      score: Math.min(100, score),
      reason: reasons.join(', ') || 'No matching criteria',
      warnings: warnings.length > 0 ? warnings : undefined,
    };
  }

  /**
   * Compare account numbers (handles masked numbers like ****1234)
   */
  private compareAccountNumbers(
    accountNum1: string,
    accountNum2: string,
  ): 'exact' | 'partial' | 'none' {
    // Remove spaces and special characters
    const clean1 = accountNum1.replace(/[\s\*\-]/g, '');
    const clean2 = accountNum2.replace(/[\s\*\-]/g, '');

    // Exact match
    if (clean1 === clean2) {
      return 'exact';
    }

    // Last 4 digits match (for masked numbers)
    const last4_1 = clean1.slice(-4);
    const last4_2 = clean2.slice(-4);

    if (last4_1 === last4_2 && last4_1.length === 4) {
      return 'partial';
    }

    return 'none';
  }

  /**
   * Compare bank names with fuzzy matching
   */
  private compareBankNames(name1: string, name2: string): number {
    const clean1 = name1.toLowerCase().replace(/[^a-z0-9]/g, '');
    const clean2 = name2.toLowerCase().replace(/[^a-z0-9]/g, '');

    if (clean1 === clean2) return 1.0;

    // Check if one contains the other
    if (clean1.includes(clean2) || clean2.includes(clean1)) {
      return 0.8;
    }

    // Levenshtein distance based similarity
    return this.stringSimilarity(clean1, clean2);
  }

  /**
   * Compare person names (handles different formats)
   */
  private compareNames(name1: string, name2: string): number {
    const clean1 = name1
      .toLowerCase()
      .replace(/[^a-z\s]/g, '')
      .trim();
    const clean2 = name2
      .toLowerCase()
      .replace(/[^a-z\s]/g, '')
      .trim();

    if (clean1 === clean2) return 1.0;

    // Split into parts and compare
    const parts1 = clean1.split(/\s+/);
    const parts2 = clean2.split(/\s+/);

    // Check if all parts of shorter name are in longer name
    const shortParts = parts1.length < parts2.length ? parts1 : parts2;
    const longParts = parts1.length >= parts2.length ? parts1 : parts2;

    const matches = shortParts.filter((part) => longParts.includes(part));

    return matches.length / shortParts.length;
  }

  /**
   * Generic string similarity using Levenshtein distance
   */
  private compareStrings(str1: string, str2: string): number {
    const clean1 = str1.toLowerCase().trim();
    const clean2 = str2.toLowerCase().trim();

    if (clean1 === clean2) return 1.0;

    return this.stringSimilarity(clean1, clean2);
  }

  /**
   * Calculate string similarity (0-1) using Levenshtein distance
   */
  private stringSimilarity(str1: string, str2: string): number {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;

    if (longer.length === 0) return 1.0;

    const editDistance = this.levenshteinDistance(longer, shorter);
    return (longer.length - editDistance) / longer.length;
  }

  /**
   * Calculate Levenshtein distance between two strings
   */
  private levenshteinDistance(str1: string, str2: string): number {
    const matrix: number[][] = [];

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
   * Update account metadata after successful statement upload
   */
  async updateAccountMetadata(
    accountId: string,
    statementData: {
      accountNumberLast4?: string;
      bankName?: string;
      metadata?: Record<string, unknown>;
    },
  ): Promise<void> {
    const account = await this.accountRepository.findOne({
      where: { id: accountId },
    });

    if (!account) return;

    let updated = false;

    // Add to alternate account numbers if different
    if (
      statementData.accountNumberLast4 &&
      statementData.accountNumberLast4 !== account.accountNumberLast4
    ) {
      const alternates = account.alternateAccountNumbers || [];
      if (!alternates.includes(statementData.accountNumberLast4)) {
        alternates.push(statementData.accountNumberLast4);
        account.alternateAccountNumbers = alternates;
        updated = true;
      }
    }

    // Add to alternate bank names if different
    if (statementData.bankName && statementData.bankName !== account.bankName) {
      const alternateBanks = account.alternateBankNames || [];
      if (!alternateBanks.includes(statementData.bankName)) {
        alternateBanks.push(statementData.bankName);
        account.alternateBankNames = alternateBanks;
        updated = true;
      }
    }

    // Update statement metadata
    // TODO: contextSnapshot removed; using metadata field instead
    if ((statementData as any).metadata) {
      account.statementMetadata = {
        ...account.statementMetadata,
        ...(statementData as any).metadata,
        lastUploadedAt: new Date(),
        totalStatementsUploaded: (account.statementMetadata?.totalStatementsUploaded || 0) + 1,
      };
      updated = true;
    }

    if (updated) {
      await this.accountRepository.save(account);
      this.logger.log(`Updated metadata for account ${accountId}`);
    }
  }
}
