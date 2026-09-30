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
var TransactionImportService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionImportService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const entities_2 = require("../../database/entities");
const transactions_service_1 = require("./transactions.service");
let TransactionImportService = TransactionImportService_1 = class TransactionImportService {
    constructor(transactionRepository, accountRepository, tagRepository, documentProcessingRequestRepository, dataSource, transactionsService) {
        this.transactionRepository = transactionRepository;
        this.accountRepository = accountRepository;
        this.tagRepository = tagRepository;
        this.documentProcessingRequestRepository = documentProcessingRequestRepository;
        this.dataSource = dataSource;
        this.transactionsService = transactionsService;
        this.logger = new common_1.Logger(TransactionImportService_1.name);
    }
    async validateAccountMatch(accountId, parsedAccountNumber, parsedBankName, userId) {
        const account = await this.accountRepository.findOne({
            where: { id: accountId, userId },
        });
        if (!account) {
            throw new common_1.NotFoundException('Account not found');
        }
        const warnings = [];
        let confidence = 100;
        let accountNumberMatch = false;
        let bankNameMatch = false;
        if (parsedAccountNumber) {
            const normalizedParsed = this.normalizeAccountNumber(parsedAccountNumber);
            const normalizedAccount = this.normalizeAccountNumber(account.accountNumberLast4);
            if (normalizedAccount && normalizedParsed.includes(normalizedAccount)) {
                accountNumberMatch = true;
            }
            else if (account.alternateAccountNumbers?.length > 0) {
                accountNumberMatch = account.alternateAccountNumbers.some((altNum) => normalizedParsed.includes(this.normalizeAccountNumber(altNum)));
            }
            if (!accountNumberMatch) {
                warnings.push(`Account number mismatch: Statement shows ${parsedAccountNumber}, but account ${account.name} has ${account.accountNumberLast4 || 'no account number'}`);
                confidence -= 50;
            }
        }
        if (parsedBankName && account.bankName) {
            const normalizedParsedBank = parsedBankName.toLowerCase().trim();
            const normalizedAccountBank = account.bankName.toLowerCase().trim();
            if (normalizedParsedBank.includes(normalizedAccountBank) ||
                normalizedAccountBank.includes(normalizedParsedBank)) {
                bankNameMatch = true;
            }
            else if (account.alternateBankNames?.length > 0) {
                bankNameMatch = account.alternateBankNames.some((altBank) => normalizedParsedBank.includes(altBank.toLowerCase()));
            }
            if (!bankNameMatch) {
                warnings.push(`Bank name mismatch: Statement shows ${parsedBankName}, but account is set to ${account.bankName}`);
                confidence -= 30;
            }
        }
        let suggestions = [];
        if (confidence < 70 && parsedAccountNumber) {
            const allAccounts = await this.accountRepository.find({ where: { userId } });
            suggestions = allAccounts
                .filter((acc) => acc.id !== accountId)
                .map((acc) => ({
                accountId: acc.id,
                accountName: acc.name,
                confidence: this.calculateAccountMatchConfidence(acc, parsedAccountNumber, parsedBankName),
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
    async checkDuplicate(userId, accountId, transaction, statementId) {
        const txDate = new Date(transaction.editedDate || transaction.date);
        const txAmount = transaction.editedAmount || transaction.amount;
        const txDescription = transaction.editedDescription || transaction.description;
        const startDate = new Date(txDate);
        startDate.setDate(startDate.getDate() - 3);
        const endDate = new Date(txDate);
        endDate.setDate(endDate.getDate() + 3);
        const similarTransactions = await this.transactionRepository.find({
            where: {
                userId,
                accountId,
                date: (0, typeorm_2.Between)(startDate, endDate),
            },
        });
        for (const existing of similarTransactions) {
            const amountMatch = Math.abs(parseFloat(existing.amount.toString()) - txAmount) < 0.01;
            const existingDate = existing.date instanceof Date ? existing.date : new Date(existing.date);
            const dateMatch = existingDate.toISOString().split('T')[0] === txDate.toISOString().split('T')[0];
            const descriptionSimilarity = this.calculateStringSimilarity(existing.description, txDescription);
            if (amountMatch && dateMatch && descriptionSimilarity > 0.9) {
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
    async detectSelfTransfers(userId, transactions) {
        const selfTransferPairs = new Map();
        const userAccounts = await this.accountRepository.find({
            where: { userId },
            select: ['id', 'name', 'accountNumberLast4'],
        });
        const transactionsByDateAmount = new Map();
        transactions.forEach((tx, index) => {
            if (tx.skip)
                return;
            const txDate = new Date(tx.editedDate || tx.date).toISOString().split('T')[0];
            const txAmount = Math.abs(tx.editedAmount || tx.amount);
            const key = `${txDate}_${txAmount}`;
            if (!transactionsByDateAmount.has(key)) {
                transactionsByDateAmount.set(key, []);
            }
            transactionsByDateAmount.get(key).push(index);
        });
        for (const [, indices] of transactionsByDateAmount) {
            if (indices.length < 2)
                continue;
            for (let i = 0; i < indices.length; i++) {
                for (let j = i + 1; j < indices.length; j++) {
                    const tx1 = transactions[indices[i]];
                    const tx2 = transactions[indices[j]];
                    if (tx1.type === tx2.type)
                        continue;
                    const isTransferDescription = this.isTransferDescription(tx1.description) ||
                        this.isTransferDescription(tx2.description) ||
                        this.descriptionsMatchTransfer(tx1.description, tx2.description, userAccounts);
                    if (isTransferDescription) {
                        selfTransferPairs.set(indices[i], indices[j]);
                        selfTransferPairs.set(indices[j], indices[i]);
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
    async bulkImport(request) {
        const { userId, accountId, importLogId: statementId, transactions, createStatementTag, statementTagName, } = request;
        const account = await this.accountRepository.findOne({
            where: { id: accountId, userId },
        });
        if (!account) {
            throw new common_1.NotFoundException('Account not found');
        }
        const statement = await this.documentProcessingRequestRepository.findOne({
            where: { id: statementId, userId },
        });
        if (!statement) {
            throw new common_1.NotFoundException('Statement not found');
        }
        const result = {
            imported: 0,
            skipped: 0,
            duplicates: 0,
            errors: 0,
            transactionIds: [],
            warnings: [],
            selfTransferPairs: [],
        };
        let statementTag = null;
        if (createStatementTag) {
            const tagName = statementTagName || `Statement ${statement.originalFileName}`;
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
        await this.detectSelfTransfers(userId, transactions);
        const importedTransactions = new Map();
        const batchSignatures = new Set();
        await this.dataSource.transaction(async (manager) => {
            const transactionRepo = manager.getRepository(entities_1.Transaction);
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
                        result.warnings.push(`Transaction on ${tx.date} for ${tx.amount} skipped: ${duplicateCheck.reason}`);
                        continue;
                    }
                    batchSignatures.add(signature);
                    const type = this.determineTransactionType(tx);
                    const isIncomingTransfer = type === entities_1.TransactionType.TRANSFER && (tx.editedType || tx.type) === 'credit';
                    const savedTransaction = await this.transactionsService.createCanonicalInManager(manager, userId, {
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
                        source: entities_1.TransactionSource.IMPORT_FILE,
                        statementId,
                        tagIds: [...(tx.tags || []), ...(statementTag ? [statementTag.id] : [])],
                        transferToAccountId: isIncomingTransfer ? accountId : tx.transferToAccountId,
                        type,
                    });
                    importedTransactions.set(i, savedTransaction);
                    result.transactionIds.push(savedTransaction.id);
                    result.imported++;
                }
                catch (error) {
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
        this.logger.log(`Bulk import completed: ${result.imported} imported, ${result.skipped} skipped, ${result.duplicates} duplicates, ${result.errors} errors`);
        return result;
    }
    normalizeAccountNumber(accountNumber) {
        if (!accountNumber)
            return '';
        return accountNumber.replace(/[^0-9]/g, '').toLowerCase();
    }
    calculateAccountMatchConfidence(account, parsedAccountNumber, parsedBankName) {
        let confidence = 0;
        if (parsedAccountNumber && account.accountNumberLast4) {
            const normalizedParsed = this.normalizeAccountNumber(parsedAccountNumber);
            const normalizedAccount = this.normalizeAccountNumber(account.accountNumberLast4);
            if (normalizedParsed.includes(normalizedAccount)) {
                confidence += 60;
            }
            else if (account.alternateAccountNumbers?.some((altNum) => normalizedParsed.includes(this.normalizeAccountNumber(altNum)))) {
                confidence += 50;
            }
        }
        if (parsedBankName && account.bankName) {
            const normalizedParsedBank = parsedBankName.toLowerCase().trim();
            const normalizedAccountBank = account.bankName.toLowerCase().trim();
            if (normalizedParsedBank.includes(normalizedAccountBank) ||
                normalizedAccountBank.includes(normalizedParsedBank)) {
                confidence += 40;
            }
        }
        return confidence;
    }
    calculateStringSimilarity(str1, str2) {
        const s1 = str1.toLowerCase().trim();
        const s2 = str2.toLowerCase().trim();
        if (s1 === s2)
            return 1.0;
        const longer = s1.length > s2.length ? s1 : s2;
        if (longer.length === 0)
            return 1.0;
        const editDistance = this.levenshteinDistance(s1, s2);
        return (longer.length - editDistance) / longer.length;
    }
    levenshteinDistance(str1, str2) {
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
                }
                else {
                    matrix[i][j] = Math.min(matrix[i - 1][j - 1] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j] + 1);
                }
            }
        }
        return matrix[str2.length][str1.length];
    }
    isTransferDescription(description) {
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
    descriptionsMatchTransfer(desc1, desc2, userAccounts) {
        const accountNames = userAccounts.map((acc) => acc.name.toLowerCase());
        const accountNumbers = userAccounts
            .filter((acc) => acc.accountNumberLast4)
            .map((acc) => this.normalizeAccountNumber(acc.accountNumberLast4));
        const lowerDesc1 = desc1.toLowerCase();
        const lowerDesc2 = desc2.toLowerCase();
        return (accountNames.some((name) => lowerDesc1.includes(name) || lowerDesc2.includes(name)) ||
            accountNumbers.some((num) => lowerDesc1.includes(num) || lowerDesc2.includes(num)));
    }
    determineTransactionType(tx) {
        if (tx.transactionType) {
            switch (tx.transactionType) {
                case 'income':
                    return entities_1.TransactionType.INCOME;
                case 'expense':
                    return entities_1.TransactionType.EXPENSE;
                case 'transfer':
                    return entities_1.TransactionType.TRANSFER;
                case 'lend':
                case 'borrow':
                    return entities_1.TransactionType.EXPENSE;
                default:
                    return entities_1.TransactionType.EXPENSE;
            }
        }
        if (tx.transferToAccountId) {
            return entities_1.TransactionType.TRANSFER;
        }
        if (tx.editedType === 'credit' || tx.type === 'credit') {
            return entities_1.TransactionType.INCOME;
        }
        else {
            return entities_1.TransactionType.EXPENSE;
        }
    }
    generateRandomColor() {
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
};
exports.TransactionImportService = TransactionImportService;
exports.TransactionImportService = TransactionImportService = TransactionImportService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Account)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Tag)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_2.DocumentProcessingRequest)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource,
        transactions_service_1.TransactionsService])
], TransactionImportService);
