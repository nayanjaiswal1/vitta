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
exports.TransactionDocumentIngestionService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const transactions_service_1 = require("./transactions.service");
const transaction_dto_1 = require("./dto/transaction.dto");
let TransactionDocumentIngestionService = class TransactionDocumentIngestionService {
    constructor(transactionRepository, requestRepository, responseRepository, lineItemRepository, transactionsService) {
        this.transactionRepository = transactionRepository;
        this.requestRepository = requestRepository;
        this.responseRepository = responseRepository;
        this.lineItemRepository = lineItemRepository;
        this.transactionsService = transactionsService;
    }
    async importStatementTransactions(params) {
        const existing = await this.transactionRepository.find({
            where: {
                userId: params.userId,
                sourceRef: params.request.id,
            },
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
        const created = await this.transactionsService.createBatchFromIngestion(params.userId, normalizedInputs);
        return {
            transactions: created,
            importedCount: created.length,
            duplicateCount: params.parsedTransactions.length - normalizedInputs.length,
            idempotent: false,
        };
    }
    async importStatementTransactionsInManager(manager, params) {
        const existing = await manager.getRepository(entities_1.Transaction).find({
            where: {
                userId: params.userId,
                sourceRef: params.request.id,
            },
        });
        if (existing.length > 0) {
            return existing;
        }
        const normalizedInputs = this.normalizeStatementTransactions(params);
        const accountCache = new Map();
        const created = [];
        for (const input of normalizedInputs) {
            created.push(await this.transactionsService.createCanonicalInManager(manager, params.userId, input, accountCache));
        }
        return created;
    }
    async confirmDocumentExpense(params) {
        const request = await this.requestRepository.findOne({
            where: { id: params.requestId, userId: params.userId },
        });
        if (!request) {
            throw new common_1.NotFoundException('Document request not found');
        }
        const response = await this.getDocumentResponse(params.userId, params.requestId, params.responseId);
        const extractedData = {
            ...(response.userEditedData || response.extractedData || {}),
            ...(params.extractedData || {}),
        };
        const existingTransaction = await this.transactionRepository.findOne({
            where: { userId: params.userId, sourceRef: request.id },
        });
        if (existingTransaction) {
            const lineItems = await this.lineItemRepository.find({
                where: { transactionId: existingTransaction.id },
            });
            return {
                transaction: await this.transactionsService.findOne(existingTransaction.id, params.userId),
                expenses: lineItems,
                request,
                response,
                idempotent: true,
            };
        }
        const normalizedTransaction = this.normalizeDocumentTransaction(params.accountId, request, response, extractedData);
        const result = await this.transactionRepository.manager.transaction(async (manager) => {
            const createdTransaction = await this.transactionsService.createCanonicalInManager(manager, params.userId, normalizedTransaction);
            const lineItems = await this.createLineItemsInManager(manager, createdTransaction, extractedData);
            response.userEditedData = extractedData;
            response.wasEdited = true;
            response.editedAt = new Date();
            response.editedByUserId = params.userId;
            await manager.getRepository(entities_1.DocumentProcessingResponse).save(response);
            return { createdTransaction, lineItems };
        });
        return {
            transaction: await this.transactionsService.findOne(result.createdTransaction.id, params.userId),
            expenses: result.lineItems,
            request,
            response: await this.getDocumentResponse(params.userId, params.requestId, response.id),
            idempotent: false,
        };
    }
    normalizeStatementTransactions(params) {
        if (!params.accountId) {
            throw new common_1.BadRequestException('Statement import requires an account');
        }
        const seen = new Set();
        const normalized = [];
        params.parsedTransactions.forEach((transaction, index) => {
            const normalizedDate = this.normalizeDateValue(transaction.date, `statement transaction ${index + 1}`);
            const normalizedAmount = Number(transaction.amount);
            if (!transaction.description?.trim()) {
                throw new common_1.BadRequestException(`Statement transaction ${index + 1} is missing a description`);
            }
            if (!Number.isFinite(normalizedAmount) || normalizedAmount <= 0) {
                throw new common_1.BadRequestException(`Statement transaction ${index + 1} has an invalid amount`);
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
                type: transaction.transactionType ||
                    (transaction.type === 'credit' ? entities_1.TransactionType.INCOME : entities_1.TransactionType.EXPENSE),
                source: entities_1.TransactionSource.IMPORT_FILE,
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
                        accountNumber: params.response.extractedData?.accountNumberLast4 || null,
                    },
                },
            });
        });
        return normalized;
    }
    normalizeDocumentTransaction(accountId, request, response, extractedData) {
        if (!accountId) {
            throw new common_1.BadRequestException('An account is required to confirm this document');
        }
        const amount = Number(extractedData.total ?? extractedData.amount);
        if (!Number.isFinite(amount) || amount <= 0) {
            throw new common_1.BadRequestException('Document amount is missing or invalid');
        }
        const description = String(extractedData.description ||
            extractedData.merchantName ||
            extractedData.vendorName ||
            'Document transaction').trim();
        if (!description) {
            throw new common_1.BadRequestException('Document description is required');
        }
        const date = this.normalizeDateValue(extractedData.date || extractedData.documentDate || new Date().toISOString().split('T')[0], 'document transaction');
        return {
            accountId,
            amount,
            date,
            description,
            type: extractedData.type === entities_1.TransactionType.INCOME
                ? entities_1.TransactionType.INCOME
                : entities_1.TransactionType.EXPENSE,
            categoryId: extractedData.categoryId || null,
            notes: this.buildDocumentNotes(extractedData),
            source: entities_1.TransactionSource.IMPORT_DOCUMENT,
            statementId: request.id,
            status: transaction_dto_1.TransactionStatus.CONFIRMED,
            scope: transaction_dto_1.TransactionScope.PERSONAL,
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
    async createLineItemsInManager(manager, transaction, extractedData) {
        const items = Array.isArray(extractedData.expenseItems) ? extractedData.expenseItems : null;
        if (!items || items.length === 0) {
            return [];
        }
        const rows = items.map((item, index) => manager.create(entities_1.TransactionLineItem, {
            transactionId: transaction.id,
            description: String(item.description || item.name || `Item ${index + 1}`),
            amount: this.normalizeExpenseAmount(item.amount, transaction.amount),
            sortOrder: index,
        }));
        return manager.getRepository(entities_1.TransactionLineItem).save(rows);
    }
    async getDocumentResponse(userId, requestId, responseId) {
        const where = responseId ? { id: responseId, requestId } : { requestId };
        const response = await this.responseRepository.findOne({
            where,
            relations: ['request'],
            order: { createdAt: 'DESC' },
        });
        if (!response || response.request.userId !== userId) {
            throw new common_1.NotFoundException('Document response not found');
        }
        return response;
    }
    buildDocumentNotes(extractedData) {
        if (!Array.isArray(extractedData.items) || extractedData.items.length === 0) {
            return extractedData.notes || undefined;
        }
        const itemNotes = extractedData.items
            .map((item) => String(item))
            .filter(Boolean)
            .join(', ');
        return extractedData.notes
            ? `${extractedData.notes}\nItems: ${itemNotes}`
            : `Items: ${itemNotes}`;
    }
    normalizePaymentMode(value) {
        if (!value) {
            return null;
        }
        const normalized = String(value).trim().toLowerCase().replace(/\s+/g, '_');
        const supportedModes = new Set([
            transaction_dto_1.PaymentMode.AUTO_DEBIT,
            transaction_dto_1.PaymentMode.BANK_TRANSFER,
            transaction_dto_1.PaymentMode.BNPL,
            transaction_dto_1.PaymentMode.CASH,
            transaction_dto_1.PaymentMode.CHEQUE,
            transaction_dto_1.PaymentMode.CRYPTO,
            transaction_dto_1.PaymentMode.CREDIT_CARD,
            transaction_dto_1.PaymentMode.DEBIT_CARD,
            transaction_dto_1.PaymentMode.NET_BANKING,
            transaction_dto_1.PaymentMode.OTHER,
            transaction_dto_1.PaymentMode.UPI,
            transaction_dto_1.PaymentMode.WALLET,
        ]);
        return supportedModes.has(normalized) ? normalized : null;
    }
    normalizeDateValue(value, context) {
        const parsed = value instanceof Date ? value : new Date(value);
        if (Number.isNaN(parsed.getTime())) {
            throw new common_1.BadRequestException(`Invalid date provided for ${context}`);
        }
        return parsed;
    }
    normalizeExpenseAmount(value, fallback) {
        const amount = Number(value);
        return Number.isFinite(amount) && amount > 0 ? amount : Number(fallback);
    }
};
exports.TransactionDocumentIngestionService = TransactionDocumentIngestionService;
exports.TransactionDocumentIngestionService = TransactionDocumentIngestionService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.DocumentProcessingRequest)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.DocumentProcessingResponse)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.TransactionLineItem)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        transactions_service_1.TransactionsService])
], TransactionDocumentIngestionService);
//# sourceMappingURL=transaction-document-ingestion.service.js.map