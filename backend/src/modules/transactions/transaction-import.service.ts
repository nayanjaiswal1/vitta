import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, Between } from 'typeorm';
import { Transaction, TransactionType, TransactionSource, Account, Tag } from '@database/entities';
import { DocumentProcessingRequest } from '@database/entities';
import { ParsedTransaction } from '../import/bank-statement-regex-parser.service';
import { TransactionsService } from './transactions.service';

export interface AccountValidationResult {
  isValid: boolean;
  confidence: number;
  warnings: string[];
  accountNumberMatch?: boolean;
  bankNameMatch?: boolean;
  suggestions?: {
    accountId: string;
    accountName: string;
    confidence: number;
  }[];
}

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  duplicateId?: string;
  similarity: number;
  reason?: string;
}

export interface BulkImportTransaction extends ParsedTransaction {
  // User edits
  editedDescription?: string;
  editedAmount?: number;
  editedDate?: string;
  editedType?: 'debit' | 'credit';

  // Categorization
  transactionType?: 'income' | 'expense' | 'transfer' | 'lend' | 'borrow';
  categoryId?: string;
  transferToAccountId?: string;
  tags?: string[];
  notes?: string;

  // Flags
  skip?: boolean; // User wants to skip this transaction
  isSelfTransfer?: boolean;
  linkedTransactionIndex?: number; // Index of linked transaction in same import

  // Link to lend/borrow/group entities
  lendBorrowId?: string;
  groupTransactionId?: string;
}

export interface BulkImportRequest {
  userId: string;
  accountId: string;
  importLogId: string; // document_processing_request.id
  transactions: BulkImportTransaction[];
  createStatementTag?: boolean; // Auto-create tag for this statement
  statementTagName?: string; // Custom tag name
}

export interface BulkImportResult {
  imported: number;
  skipped: number;
  duplicates: number;
  errors: number;
  transactionIds: string[];
  tagId?: string;
  warnings: string[];
  selfTransferPairs: Array<{ debitId: string; creditId: string }>;
}

@Injectable()
export class TransactionImportService {
  private readonly logger = new Logger(TransactionImportService.name);

  constructor(
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(Account)
    private accountRepository: Repository<Account>,
    @InjectRepository(Tag)
    private tagRepository: Repository<Tag>,
    @InjectRepository(DocumentProcessingRequest)
    private documentProcessingRequestRepository: Repository<DocumentProcessingRequest>,
    private readonly dataSource: DataSource,
    private readonly transactionsService: TransactionsService,
  ) {}

  /**
   * Validate if the parsed statement matches the target account
   */
  async validateAccountMatch(
    accountId: string,
    parsedAccountNumber: string,
    parsedBankName: string,
    userId: string,
  ): Promise<AccountValidationResult> {
    const account = await this.accountRepository.findOne({
      where: { id: accountId, userId },
    });

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    const warnings: string[] = [];
    let confidence = 100;
    let accountNumberMatch = false;
    let bankNameMatch = false;

    // Check account number
    if (parsedAccountNumber) {
      const normalizedParsed = this.normalizeAccountNumber(parsedAccountNumber);
      const normalizedAccount = this.normalizeAccountNumber(account.accountNumberLast4);

      // Check primary account number
      if (normalizedAccount && normalizedParsed.includes(normalizedAccount)) {
        accountNumberMatch = true;
      } else if (account.alternateAccountNumbers?.length > 0) {
        // Check alternate account numbers
        accountNumberMatch = account.alternateAccountNumbers.some((altNum) =>
          normalizedParsed.includes(this.normalizeAccountNumber(altNum)),
        );
      }

      if (!accountNumberMatch) {
        warnings.push(
          `Account number mismatch: Statement shows ${parsedAccountNumber}, but account ${account.name} has ${account.accountNumberLast4 || 'no account number'}`,
        );
        confidence -= 50;
      }
    }

    // Check bank name
    if (parsedBankName && account.bankName) {
      const normalizedParsedBank = parsedBankName.toLowerCase().trim();
      const normalizedAccountBank = account.bankName.toLowerCase().trim();

      if (
        normalizedParsedBank.includes(normalizedAccountBank) ||
        normalizedAccountBank.includes(normalizedParsedBank)
      ) {
        bankNameMatch = true;
      } else if (account.alternateBankNames?.length > 0) {
        bankNameMatch = account.alternateBankNames.some((altBank) =>
          normalizedParsedBank.includes(altBank.toLowerCase()),
        );
      }

      if (!bankNameMatch) {
        warnings.push(
          `Bank name mismatch: Statement shows ${parsedBankName}, but account is set to ${account.bankName}`,
        );
        confidence -= 30;
      }
    }

    // Find better matching accounts if validation failed
    let suggestions: AccountValidationResult['suggestions'] = [];
    if (confidence < 70 && parsedAccountNumber) {
      const allAccounts = await this.accountRepository.find({ where: { userId } });
      suggestions = allAccounts
        .filter((acc) => acc.id !== accountId)
        .map((acc) => ({
          accountId: acc.id,
          accountName: acc.name,
          confidence: this.calculateAccountMatchConfidence(
            acc,
            parsedAccountNumber,
            parsedBankName,
          ),
        }))
        .filter((s) => s.confidence > confidence)
        .sort((a, b) => b.confidence - a.confidence)
        .slice(0, 3);
    }

    return {
      isValid: confidence >= 70,
      confidence,
      warnings,
      accountNumberMatch,
      bankNameMatch,
      suggestions,
    };
  }

  /**
   * Check if a transaction is a duplicate
   */
  async checkDuplicate(
    userId: string,
    accountId: string,
    transaction: BulkImportTransaction,
    statementId?: string,
  ): Promise<DuplicateCheckResult> {
    const txDate = new Date(transaction.editedDate || transaction.date);
    const txAmount = transaction.editedAmount || transaction.amount;
    const txDescription = transaction.editedDescription || transaction.description;

    // Search for similar transactions within +/- 3 days
    const startDate = new Date(txDate);
    startDate.setDate(startDate.getDate() - 3);
    const endDate = new Date(txDate);
    endDate.setDate(endDate.getDate() + 3);

    const similarTransactions = await this.transactionRepository.find({
      where: {
        userId,
        accountId,
        date: Between(startDate, endDate),
      },
    });

    // Find exact matches
    for (const existing of similarTransactions) {
      const amountMatch = Math.abs(parseFloat(existing.amount.toString()) - txAmount) < 0.01;

      // Ensure date is a Date object
      const existingDate = existing.date instanceof Date ? existing.date : new Date(existing.date);
      const dateMatch =
        existingDate.toISOString().split('T')[0] === txDate.toISOString().split('T')[0];

      const descriptionSimilarity = this.calculateStringSimilarity(
        existing.description,
        txDescription,
      );

      // Exact duplicate
      if (amountMatch && dateMatch && descriptionSimilarity > 0.9) {
        // Don't mark as duplicate if from different statements
        if (existing.sourceRef && statementId && existing.sourceRef !== statementId) {
          continue;
        }

        return {
          isDuplicate: true,
          duplicateId: existing.id,
          similarity: 1.0,
          reason: 'Exact match on date, amount, and description',
        };
      }

      // Very likely duplicate
      if (amountMatch && dateMatch && descriptionSimilarity > 0.7) {
        return {
          isDuplicate: true,
          duplicateId: existing.id,
          similarity: 0.85,
          reason: 'Match on date and amount with similar description',
        };
      }
    }

    return { isDuplicate: false, similarity: 0 };
  }

  /**
   * Detect self-transfers between user's accounts
   */
  async detectSelfTransfers(
    userId: string,
    transactions: BulkImportTransaction[],
  ): Promise<Map<number, number>> {
    // Map of transaction index to its linked pair index
    const selfTransferPairs = new Map<number, number>();

    // Get all user's accounts
    const userAccounts = await this.accountRepository.find({
      where: { userId },
      select: { id: true, name: true, accountNumberLast4: true },
    });

    // LedgerGroup transactions by date and amount
    const transactionsByDateAmount = new Map<string, number[]>();

    transactions.forEach((tx, index) => {
      if (tx.skip) return;

      const txDate = new Date(tx.editedDate || tx.date).toISOString().split('T')[0];
      const txAmount = Math.abs(tx.editedAmount || tx.amount);
      const key = `${txDate}_${txAmount}`;

      if (!transactionsByDateAmount.has(key)) {
        transactionsByDateAmount.set(key, []);
      }
      transactionsByDateAmount.get(key).push(index);
    });

    // Check for matching debits and credits on same date/amount
    for (const [, indices] of transactionsByDateAmount) {
      if (indices.length < 2) continue;

      for (let i = 0; i < indices.length; i++) {
        for (let j = i + 1; j < indices.length; j++) {
          const tx1 = transactions[indices[i]];
          const tx2 = transactions[indices[j]];

          // One must be debit, other credit
          if (tx1.type === tx2.type) continue;

          // Check if descriptions suggest transfer
          const isTransferDescription =
            this.isTransferDescription(tx1.description) ||
            this.isTransferDescription(tx2.description) ||
            this.descriptionsMatchTransfer(tx1.description, tx2.description, userAccounts);

          if (isTransferDescription) {
            selfTransferPairs.set(indices[i], indices[j]);
            selfTransferPairs.set(indices[j], indices[i]);

            // Mark them
            tx1.isSelfTransfer = true;
            tx2.isSelfTransfer = true;
            tx1.linkedTransactionIndex = indices[j];
            tx2.linkedTransactionIndex = indices[i];
          }
        }
      }
    }

    return selfTransferPairs;
  }

  /**
   * Bulk import transactions
   */
  async bulkImport(request: BulkImportRequest): Promise<BulkImportResult> {
    const {
      userId,
      accountId,
      importLogId: statementId,
      transactions,
      createStatementTag,
      statementTagName,
    } = request;

    // Verify account exists
    const account = await this.accountRepository.findOne({
      where: { id: accountId, userId },
    });
    if (!account) {
      throw new NotFoundException('Account not found');
    }

    // Verify statement exists
    const statement = await this.documentProcessingRequestRepository.findOne({
      where: { id: statementId, userId },
    });
    if (!statement) {
      throw new NotFoundException('Statement not found');
    }

    const result: BulkImportResult = {
      imported: 0,
      skipped: 0,
      duplicates: 0,
      errors: 0,
      transactionIds: [],
      warnings: [],
      selfTransferPairs: [],
    };

    // Create statement tag if requested
    let statementTag: Tag | null = null;
    if (createStatementTag) {
      const tagName = statementTagName || `Statement ${statement.originalFileName}`;

      // Check if tag already exists
      statementTag = await this.tagRepository.findOne({
        where: { name: tagName, userId },
      });

      if (!statementTag) {
        statementTag = this.tagRepository.create({
          name: tagName,
          userId,
          color: this.generateRandomColor(),
        });
        await this.tagRepository.save(statementTag);
      }
      result.tagId = statementTag.id;
    }

    // Detect self-transfers first
    await this.detectSelfTransfers(userId, transactions);

    const importedTransactions = new Map<number, Transaction>();
    const batchSignatures = new Set<string>();

    await this.dataSource.transaction(async (manager) => {
      const transactionRepo = manager.getRepository(Transaction);

      for (let i = 0; i < transactions.length; i++) {
        const tx = transactions[i];

        try {
          if (tx.skip) {
            result.skipped++;
            continue;
          }

          const signature = [
            new Date(tx.editedDate || tx.date).toISOString().split('T')[0],
            (tx.editedDescription || tx.description || '').trim().toLowerCase(),
            Number(tx.editedAmount || tx.amount).toFixed(2),
            tx.editedType || tx.type,
          ].join('|');

          if (batchSignatures.has(signature)) {
            result.duplicates++;
            result.warnings.push(`Transaction ${i} skipped: duplicate within import batch`);
            continue;
          }

          const duplicateCheck = await this.checkDuplicate(userId, accountId, tx, statementId);
          if (duplicateCheck.isDuplicate) {
            result.duplicates++;
            result.warnings.push(
              `Transaction on ${tx.date} for ${tx.amount} skipped: ${duplicateCheck.reason}`,
            );
            continue;
          }

          batchSignatures.add(signature);

          // A transfer row runs from → to: a debit leaves this account, a credit arrives in it.
          const type = this.determineTransactionType(tx);
          const isIncomingTransfer =
            type === TransactionType.TRANSFER && (tx.editedType || tx.type) === 'credit';
          const savedTransaction = await this.transactionsService.createCanonicalInManager(
            manager,
            userId,
            {
              accountId: isIncomingTransfer ? tx.transferToAccountId : accountId,
              amount: tx.editedAmount || tx.amount,
              categoryId: tx.categoryId,
              date: new Date(tx.editedDate || tx.date),
              description: tx.editedDescription || tx.description,
              isSelfTransfer: tx.isSelfTransfer || false,
              lendBorrowId: tx.lendBorrowId,
              linkedTransactionId: null,
              metadata: {
                originalParsedData: tx,
                statementBalance: tx.balance,
              },
              notes: tx.notes,
              referenceNumber: tx.reference,
              source: TransactionSource.IMPORT_FILE,
              statementId,
              tagIds: [...(tx.tags || []), ...(statementTag ? [statementTag.id] : [])],
              transferToAccountId: isIncomingTransfer ? accountId : tx.transferToAccountId,
              type,
            },
          );

          importedTransactions.set(i, savedTransaction);
          result.transactionIds.push(savedTransaction.id);
          result.imported++;
        } catch (error) {
          this.logger.error(`Error importing transaction ${i}:`, error);
          result.errors++;
          result.warnings.push(`Transaction ${i} failed: ${error.message}`);
        }
      }

      for (let i = 0; i < transactions.length; i++) {
        const tx = transactions[i];

        if (!tx.isSelfTransfer || tx.linkedTransactionIndex === undefined) {
          continue;
        }

        const transaction = importedTransactions.get(i);
        const linkedTransaction = importedTransactions.get(tx.linkedTransactionIndex);

        if (!transaction || !linkedTransaction) {
          continue;
        }

        transaction.transferPairId = linkedTransaction.id;
        await transactionRepo.save(transaction);

        if (tx.type === 'debit') {
          result.selfTransferPairs.push({
            debitId: transaction.id,
            creditId: linkedTransaction.id,
          });
        }
      }
    });

    this.logger.log(
      `Bulk import completed: ${result.imported} imported, ${result.skipped} skipped, ${result.duplicates} duplicates, ${result.errors} errors`,
    );

    return result;
  }

  // Helper methods

  private normalizeAccountNumber(accountNumber: string): string {
    if (!accountNumber) return '';
    return accountNumber.replace(/[^0-9]/g, '').toLowerCase();
  }

  private calculateAccountMatchConfidence(
    account: Account,
    parsedAccountNumber: string,
    parsedBankName: string,
  ): number {
    let confidence = 0;

    if (parsedAccountNumber && account.accountNumberLast4) {
      const normalizedParsed = this.normalizeAccountNumber(parsedAccountNumber);
      const normalizedAccount = this.normalizeAccountNumber(account.accountNumberLast4);

      if (normalizedParsed.includes(normalizedAccount)) {
        confidence += 60;
      } else if (
        account.alternateAccountNumbers?.some((altNum) =>
          normalizedParsed.includes(this.normalizeAccountNumber(altNum)),
        )
      ) {
        confidence += 50;
      }
    }

    if (parsedBankName && account.bankName) {
      const normalizedParsedBank = parsedBankName.toLowerCase().trim();
      const normalizedAccountBank = account.bankName.toLowerCase().trim();

      if (
        normalizedParsedBank.includes(normalizedAccountBank) ||
        normalizedAccountBank.includes(normalizedParsedBank)
      ) {
        confidence += 40;
      }
    }

    return confidence;
  }

  private calculateStringSimilarity(str1: string, str2: string): number {
    const s1 = str1.toLowerCase().trim();
    const s2 = str2.toLowerCase().trim();

    if (s1 === s2) return 1.0;

    const longer = s1.length > s2.length ? s1 : s2;
    if (longer.length === 0) return 1.0;

    const editDistance = this.levenshteinDistance(s1, s2);
    return (longer.length - editDistance) / longer.length;
  }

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

  private isTransferDescription(description: string): boolean {
    const transferKeywords = [
      'transfer',
      'trf',
      'txfr',
      'neft',
      'rtgs',
      'imps',
      'upi',
      'fund transfer',
      'account transfer',
      'internal transfer',
      'to account',
      'from account',
      'self transfer',
    ];

    const lowerDesc = description.toLowerCase();
    return transferKeywords.some((keyword) => lowerDesc.includes(keyword));
  }

  private descriptionsMatchTransfer(
    desc1: string,
    desc2: string,
    userAccounts: Account[],
  ): boolean {
    const accountNames = userAccounts.map((acc) => acc.name.toLowerCase());
    const accountNumbers = userAccounts
      .filter((acc) => acc.accountNumberLast4)
      .map((acc) => this.normalizeAccountNumber(acc.accountNumberLast4));

    const lowerDesc1 = desc1.toLowerCase();
    const lowerDesc2 = desc2.toLowerCase();

    // Check if either description mentions any of the user's accounts
    return (
      accountNames.some((name) => lowerDesc1.includes(name) || lowerDesc2.includes(name)) ||
      accountNumbers.some((num) => lowerDesc1.includes(num) || lowerDesc2.includes(num))
    );
  }

  private determineTransactionType(tx: BulkImportTransaction): TransactionType {
    // User override
    if (tx.transactionType) {
      switch (tx.transactionType) {
        case 'income':
          return TransactionType.INCOME;
        case 'expense':
          return TransactionType.EXPENSE;
        case 'transfer':
          return TransactionType.TRANSFER;
        case 'lend':
        case 'borrow':
          return TransactionType.EXPENSE;
        default:
          return TransactionType.EXPENSE;
      }
    }

    // A transfer needs the other account; a detected debit/credit pair within one statement
    // has none, so it stays a plain income/expense.
    if (tx.transferToAccountId) {
      return TransactionType.TRANSFER;
    }

    // Default based on debit/credit
    if (tx.editedType === 'credit' || tx.type === 'credit') {
      return TransactionType.INCOME;
    } else {
      return TransactionType.EXPENSE;
    }
  }

  private generateRandomColor(): string {
    const colors = [
      '#3B82F6',
      '#10B981',
      '#F59E0B',
      '#EF4444',
      '#8B5CF6',
      '#EC4899',
      '#14B8A6',
      '#F97316',
      '#6366F1',
      '#84CC16',
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }
}
