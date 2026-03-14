import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import {
  Account,
  DocumentProcessingRequest,
  DocumentProcessingResponse,
  Expense,
  ExpenseStatus,
  Transaction,
  TransactionSource,
  TransactionSourceType,
  TransactionType,
} from '@database/entities';
import { ParsedTransaction } from '../import/bank-statement-regex-parser.service';
import { CanonicalTransactionCreateInput, TransactionsService } from './transactions.service';
import { PaymentMode, TransactionScope, TransactionStatus } from './dto/transaction.dto';

interface StatementImportParams {
  userId: string;
  accountId: string;
  request: DocumentProcessingRequest;
  response: DocumentProcessingResponse;
  parsedTransactions: ParsedTransaction[];
}

interface ConfirmDocumentExpenseParams {
  userId: string;
  requestId: string;
  responseId?: string;
  accountId: string;
  extractedData?: Record<string, any>;
}

@Injectable()
export class TransactionDocumentIngestionService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
    @InjectRepository(DocumentProcessingRequest)
    private readonly requestRepository: Repository<DocumentProcessingRequest>,
    @InjectRepository(DocumentProcessingResponse)
    private readonly responseRepository: Repository<DocumentProcessingResponse>,
    @InjectRepository(Expense)
    private readonly expenseRepository: Repository<Expense>,
    private readonly transactionsService: TransactionsService,
  ) {}

  async importStatementTransactions(params: StatementImportParams) {
    const existing = await this.transactionRepository.find({
      where: {
        userId: params.userId,
        statementId: params.request.id,
        isDeleted: false,
      },
      relations: ['account', 'category', 'tags', 'lineItems', 'lineItems.category'],
      order: { date: 'ASC', createdAt: 'ASC' },
    });

    if (existing.length > 0) {
      return {
        transactions: existing,
        importedCount: existing.length,
        duplicateCount: 0,
        idempotent: true,
      };
    }

    const normalizedInputs = this.normalizeStatementTransactions(params);

    if (normalizedInputs.length === 0) {
      return { transactions: [], importedCount: 0, duplicateCount: 0, idempotent: false };
    }

    const created = await this.transactionsService.createBatchFromIngestion(
      params.userId,
      normalizedInputs,
    );

    return {
      transactions: created,
      importedCount: created.length,
      duplicateCount: params.parsedTransactions.length - normalizedInputs.length,
      idempotent: false,
    };
  }

  async importStatementTransactionsInManager(
    manager: EntityManager,
    params: StatementImportParams,
  ): Promise<Transaction[]> {
    const existing = await manager.getRepository(Transaction).find({
      where: {
        userId: params.userId,
        statementId: params.request.id,
        isDeleted: false,
      },
    });

    if (existing.length > 0) {
      return existing;
    }

    const normalizedInputs = this.normalizeStatementTransactions(params);
    const accountCache = new Map<string, Account>();
    const created: Transaction[] = [];

    for (const input of normalizedInputs) {
      created.push(
        await this.transactionsService.createCanonicalInManager(
          manager,
          params.userId,
          input,
          accountCache,
        ),
      );
    }

    return created;
  }

  async confirmDocumentExpense(params: ConfirmDocumentExpenseParams) {
    const request = await this.requestRepository.findOne({
      where: { id: params.requestId, userId: params.userId },
    });

    if (!request) {
      throw new NotFoundException('Document request not found');
    }

    const response = await this.getDocumentResponse(
      params.userId,
      params.requestId,
      params.responseId,
    );
    const extractedData = {
      ...(response.userEditedData || response.extractedData || {}),
      ...(params.extractedData || {}),
    };

    const existingExpenses = await this.expenseRepository.find({
      where: { userId: params.userId, documentRequestId: request.id },
      order: { createdAt: 'ASC' },
    });

    if (existingExpenses.length > 0) {
      const transaction = await this.transactionsService.findOne(
        existingExpenses[0].transactionId,
        params.userId,
      );
      return {
        transaction,
        expenses: existingExpenses,
        request,
        response,
        idempotent: true,
      };
    }

    const normalizedTransaction = this.normalizeDocumentTransaction(
      params.accountId,
      request,
      response,
      extractedData,
    );

    const result = await this.transactionRepository.manager.transaction(async (manager) => {
      const createdTransaction = await this.transactionsService.createCanonicalInManager(
        manager,
        params.userId,
        normalizedTransaction,
      );

      const expenses = await this.createExpenseChildrenInManager(
        manager,
        params.userId,
        createdTransaction,
        request,
        response,
        extractedData,
      );

      response.userEditedData = extractedData;
      response.wasEdited = true;
      response.editedAt = new Date();
      response.editedByUserId = params.userId;
      await manager.getRepository(DocumentProcessingResponse).save(response);

      return { createdTransaction, expenses };
    });

    return {
      transaction: await this.transactionsService.findOne(
        result.createdTransaction.id,
        params.userId,
      ),
      expenses: result.expenses,
      request,
      response: await this.getDocumentResponse(params.userId, params.requestId, response.id),
      idempotent: false,
    };
  }

  private normalizeStatementTransactions(params: StatementImportParams) {
    if (!params.accountId) {
      throw new BadRequestException('Statement import requires an account');
    }

    const seen = new Set<string>();
    const normalized: CanonicalTransactionCreateInput[] = [];

    params.parsedTransactions.forEach((transaction, index) => {
      const normalizedDate = this.normalizeDateValue(
        transaction.date,
        `statement transaction ${index + 1}`,
      );
      const normalizedAmount = Number(transaction.amount);

      if (!transaction.description?.trim()) {
        throw new BadRequestException(
          `Statement transaction ${index + 1} is missing a description`,
        );
      }

      if (!Number.isFinite(normalizedAmount) || normalizedAmount <= 0) {
        throw new BadRequestException(`Statement transaction ${index + 1} has an invalid amount`);
      }

      const signature = [
        normalizedDate.toISOString().split('T')[0],
        transaction.description.trim().toLowerCase(),
        normalizedAmount.toFixed(2),
        transaction.type,
      ].join('|');

      if (seen.has(signature)) {
        return;
      }

      seen.add(signature);
      normalized.push({
        accountId: params.accountId,
        amount: normalizedAmount,
        date: normalizedDate,
        description: transaction.description.trim(),
        type:
          (transaction.transactionType as TransactionType) ||
          (transaction.type === 'credit' ? TransactionType.INCOME : TransactionType.EXPENSE),
        source: TransactionSource.FILE_IMPORT,
        sourceType: TransactionSourceType.MANUAL,
        statementId: params.request.id,
        referenceNumber: transaction.reference || null,
        metadata: {
          documentKind: 'statement',
          documentRequestId: params.request.id,
          documentResponseId: params.response.id,
          statement: {
            originalType: transaction.type,
            runningBalance: transaction.balance ?? null,
            rawIndex: index,
            bankName: params.response.extractedData?.bankName || null,
            accountNumber: params.response.extractedData?.accountNumber || null,
          },
        },
      });
    });

    return normalized;
  }

  private normalizeDocumentTransaction(
    accountId: string,
    request: DocumentProcessingRequest,
    response: DocumentProcessingResponse,
    extractedData: Record<string, any>,
  ): CanonicalTransactionCreateInput {
    if (!accountId) {
      throw new BadRequestException('An account is required to confirm this document');
    }

    const amount = Number(extractedData.total ?? extractedData.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('Document amount is missing or invalid');
    }

    const description = String(
      extractedData.description ||
        extractedData.merchantName ||
        extractedData.vendorName ||
        'Document transaction',
    ).trim();

    if (!description) {
      throw new BadRequestException('Document description is required');
    }

    const date = this.normalizeDateValue(
      extractedData.date || extractedData.documentDate || new Date().toISOString().split('T')[0],
      'document transaction',
    );

    return {
      accountId,
      amount,
      date,
      description,
      type:
        extractedData.type === TransactionType.INCOME
          ? TransactionType.INCOME
          : TransactionType.EXPENSE,
      categoryId: extractedData.categoryId || null,
      notes: this.buildDocumentNotes(extractedData),
      source: TransactionSource.CHAT,
      sourceType: TransactionSourceType.MANUAL,
      statementId: request.id,
      status: TransactionStatus.CONFIRMED,
      scope: TransactionScope.PERSONAL,
      paymentMode: this.normalizePaymentMode(extractedData.paymentMethod),
      metadata: {
        documentKind: 'invoice',
        documentRequestId: request.id,
        documentResponseId: response.id,
        merchantName: extractedData.merchantName || extractedData.vendorName || null,
        documentSummary: {
          merchantName: extractedData.merchantName || extractedData.vendorName || null,
          invoiceNumber: extractedData.invoiceNumber || extractedData.receiptNumber || null,
          documentDate: extractedData.date || null,
          subtotal: extractedData.subtotal || null,
          tax: extractedData.tax || null,
          tip: extractedData.tip || null,
          discount: extractedData.discount || null,
          total: amount,
          currency: extractedData.currency || null,
          paymentMode: this.normalizePaymentMode(extractedData.paymentMethod),
          lineItems: Array.isArray(extractedData.items) ? extractedData.items : [],
          provider: response.provider,
          confidence: response.confidence,
          requestId: request.id,
          responseId: response.id,
        },
      },
    };
  }

  private async createExpenseChildrenInManager(
    manager: EntityManager,
    userId: string,
    transaction: Transaction,
    request: DocumentProcessingRequest,
    response: DocumentProcessingResponse,
    extractedData: Record<string, any>,
  ) {
    const baseExpense = {
      userId,
      transactionId: transaction.id,
      accountId: transaction.accountId,
      documentRequestId: request.id,
      documentResponseId: response.id,
      merchantName: extractedData.merchantName || extractedData.vendorName || null,
      invoiceNumber: extractedData.invoiceNumber || extractedData.receiptNumber || null,
      currency: extractedData.currency || transaction.currency || 'USD',
      expenseDate: transaction.date,
      status: ExpenseStatus.CONFIRMED,
    };

    const items = Array.isArray(extractedData.expenseItems) ? extractedData.expenseItems : null;

    const rows =
      items && items.length > 0
        ? items.map((item: Record<string, any>, index: number) =>
            manager.create(Expense, {
              ...baseExpense,
              description: String(item.description || item.name || `Expense item ${index + 1}`),
              lineItemIndex: index,
              amount: this.normalizeExpenseAmount(item.amount, transaction.amount),
              metadata: item,
            }),
          )
        : [
            manager.create(Expense, {
              ...baseExpense,
              description: String(
                extractedData.description ||
                  extractedData.merchantName ||
                  extractedData.vendorName ||
                  transaction.description,
              ),
              lineItemIndex: null,
              amount: Number(transaction.amount),
              metadata: {
                items: Array.isArray(extractedData.items) ? extractedData.items : [],
              },
            }),
          ];

    return manager.getRepository(Expense).save(rows);
  }

  private async getDocumentResponse(userId: string, requestId: string, responseId?: string) {
    const where = responseId ? { id: responseId, requestId } : { requestId };
    const response = await this.responseRepository.findOne({
      where,
      relations: ['request'],
      order: { createdAt: 'DESC' },
    });

    if (!response || response.request.userId !== userId) {
      throw new NotFoundException('Document response not found');
    }

    return response;
  }

  private buildDocumentNotes(extractedData: Record<string, any>) {
    if (!Array.isArray(extractedData.items) || extractedData.items.length === 0) {
      return extractedData.notes || undefined;
    }

    const itemNotes = extractedData.items
      .map((item: unknown) => String(item))
      .filter(Boolean)
      .join(', ');

    return extractedData.notes
      ? `${extractedData.notes}\nItems: ${itemNotes}`
      : `Items: ${itemNotes}`;
  }

  private normalizePaymentMode(value: unknown): PaymentMode | null {
    if (!value) {
      return null;
    }

    const normalized = String(value).trim().toLowerCase().replace(/\s+/g, '_');
    const supportedModes = new Set<PaymentMode>([
      PaymentMode.AUTO_DEBIT,
      PaymentMode.BANK_TRANSFER,
      PaymentMode.BNPL,
      PaymentMode.CASH,
      PaymentMode.CHEQUE,
      PaymentMode.CRYPTO,
      PaymentMode.CREDIT_CARD,
      PaymentMode.DEBIT_CARD,
      PaymentMode.NET_BANKING,
      PaymentMode.OTHER,
      PaymentMode.UPI,
      PaymentMode.WALLET,
    ]);

    return supportedModes.has(normalized as PaymentMode) ? (normalized as PaymentMode) : null;
  }

  private normalizeDateValue(value: string | Date, context: string) {
    const parsed = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException(`Invalid date provided for ${context}`);
    }
    return parsed;
  }

  private normalizeExpenseAmount(value: unknown, fallback: number) {
    const amount = Number(value);
    return Number.isFinite(amount) && amount > 0 ? amount : Number(fallback);
  }
}
