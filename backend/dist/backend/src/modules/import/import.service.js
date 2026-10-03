"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var ImportService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ImportService = void 0;
const transaction_entity_1 = require("../../database/entities/transaction.entity");
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const ImportType = entities_1.ImportSourceKind;
const csv_parser_1 = __importDefault(require("csv-parser"));
const xlsx = __importStar(require("xlsx"));
const stream_1 = require("stream");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const os = __importStar(require("os"));
const uuid_1 = require("uuid");
const bank_statement_parser_service_1 = require("./bank-statement-parser.service");
const account_matching_service_1 = require("../accounts/account-matching.service");
const process_statement_with_password_dto_1 = require("../document-processing/dto/process-statement-with-password.dto");
const FILE_CONSTANTS = {
    MAX_FILE_SIZE: 50 * 1024 * 1024,
    MAX_SIZE_MB: 50,
    PREVIEW_COUNT: 10,
    TRANSACTION_FETCH_LIMIT: 1000,
};
const IMPORT_CONSTANTS = { MAX_ROWS: 10000, MAX_FAILURE_RATE: 0.5 };
let ImportService = ImportService_1 = class ImportService {
    constructor(importLogRepository, transactionRepository, accountRepository, dataSource, bankStatementParserService, accountMatchingService) {
        this.importLogRepository = importLogRepository;
        this.transactionRepository = transactionRepository;
        this.accountRepository = accountRepository;
        this.dataSource = dataSource;
        this.bankStatementParserService = bankStatementParserService;
        this.accountMatchingService = accountMatchingService;
        this.logger = new common_1.Logger(ImportService_1.name);
    }
    async createImportLog(userId, createDto) {
        const importLog = this.importLogRepository.create({
            ...createDto,
            userId,
            status: entities_1.ImportStatus.PENDING,
            totalRecords: 0,
            successfulRecords: 0,
            failedRecords: 0,
        });
        return this.importLogRepository.save(importLog);
    }
    async parseFile(user, parseDto) {
        try {
            const base64Data = parseDto.fileContent.split(',')[1] || parseDto.fileContent;
            const buffer = Buffer.from(base64Data, 'base64');
            let transactions = [];
            let method = 'basic';
            let suggestedAccount = null;
            switch (parseDto.fileType) {
                case ImportType.CSV:
                    transactions = await this.parseCSV(buffer, parseDto.mappingConfig);
                    break;
                case ImportType.EXCEL:
                    transactions = await this.parseExcel(buffer, parseDto.mappingConfig);
                    break;
                case ImportType.PDF:
                    const result = await this.parsePDF(buffer, user);
                    transactions = result.transactions;
                    method = result.method;
                    suggestedAccount = result.suggestedAccount;
                    break;
                default:
                    throw new common_1.BadRequestException('Unsupported file type');
            }
            return {
                success: true,
                transactionCount: transactions.length,
                transactions,
                preview: transactions.slice(0, FILE_CONSTANTS.PREVIEW_COUNT),
                method,
                suggestedAccount,
            };
        }
        catch (error) {
            this.logger.error('File parsing failed', error.stack);
            if (error instanceof SyntaxError) {
                throw new common_1.BadRequestException('Invalid file format. Please ensure the file is valid CSV/Excel.');
            }
            else if (error.code === 'LIMIT_FILE_SIZE') {
                throw new common_1.BadRequestException(`File size exceeds maximum allowed (${FILE_CONSTANTS.MAX_SIZE_MB}MB).`);
            }
            else {
                throw new common_1.BadRequestException('Failed to parse file. Please check the file format and try again.');
            }
        }
    }
    async confirmImport(userId, confirmDto) {
        const importLog = await this.importLogRepository.findOne({
            where: { id: confirmDto.importId, userId },
        });
        if (!importLog) {
            throw new common_1.NotFoundException('Import log not found');
        }
        try {
            await this.dataSource.transaction(async (manager) => {
                importLog.status = entities_1.ImportStatus.PROCESSING;
                importLog.totalRecords = confirmDto.transactions.length;
                await manager.save(importLog);
                const successfulTransactions = [];
                const failedTransactions = [];
                for (const txData of confirmDto.transactions) {
                    try {
                        const accountId = txData.accountId || confirmDto.defaultAccountId;
                        const account = await manager.findOne(entities_1.Account, {
                            where: { id: accountId, userId },
                        });
                        if (!account) {
                            throw new common_1.NotFoundException(`Account not found: ${accountId}`);
                        }
                        const { description, ...txFields } = txData;
                        const transaction = manager.create(entities_1.Transaction, {
                            ...txFields,
                            name: '',
                            metadata: (0, transaction_entity_1.statementMeta)(description),
                            userId,
                            accountId,
                            source: 'import',
                            importId: importLog.id,
                        });
                        const saved = await manager.save(transaction);
                        const balanceChange = txData.type === 'income' ? txData.amount : -txData.amount;
                        await manager.increment(entities_1.Account, { id: accountId }, 'balance', balanceChange);
                        successfulTransactions.push(saved);
                    }
                    catch (error) {
                        failedTransactions.push({
                            data: txData,
                            error: error.message,
                        });
                        if (failedTransactions.length >
                            confirmDto.transactions.length * IMPORT_CONSTANTS.MAX_FAILURE_RATE) {
                            throw new common_1.BadRequestException(`Too many failures (${failedTransactions.length}), aborting import`);
                        }
                    }
                }
                importLog.status =
                    failedTransactions.length === 0
                        ? entities_1.ImportStatus.COMPLETED
                        : entities_1.ImportStatus.PARTIALLY_COMPLETED;
                importLog.successfulRecords = successfulTransactions.length;
                importLog.failedRecords = failedTransactions.length;
                importLog.completedAt = new Date();
                importLog.errors = failedTransactions.length > 0 ? failedTransactions : undefined;
                await manager.save(importLog);
            });
            const finalImportLog = await this.importLogRepository.findOne({
                where: { id: importLog.id },
            });
            return {
                importId: finalImportLog.id,
                status: finalImportLog.status,
                totalRecords: finalImportLog.totalRecords,
                successfulRecords: finalImportLog.successfulRecords,
                failedRecords: finalImportLog.failedRecords,
                failedTransactions: finalImportLog.errors,
            };
        }
        catch (error) {
            importLog.status = entities_1.ImportStatus.FAILED;
            importLog.errors = [{ code: 'ERROR', message: error.message }];
            await this.importLogRepository.save(importLog);
            throw new common_1.BadRequestException('Import failed: ' + error.message);
        }
    }
    async getImportHistory(userId, status, type) {
        const where = { userId };
        if (status)
            where.status = status;
        if (type)
            where.type = type;
        return this.importLogRepository.find({
            where,
            order: { createdAt: 'DESC' },
        });
    }
    async getImportDetails(userId, importId) {
        const importLog = await this.importLogRepository.findOne({
            where: { id: importId, userId },
        });
        if (!importLog) {
            throw new common_1.NotFoundException('Import log not found');
        }
        const transactions = await this.transactionRepository.find({
            where: { userId },
            take: FILE_CONSTANTS.TRANSACTION_FETCH_LIMIT,
            order: { date: 'DESC' },
        });
        return {
            importLog,
            transactions,
            sampleTransactions: transactions.slice(0, FILE_CONSTANTS.PREVIEW_COUNT),
        };
    }
    async deleteImport(userId, importId) {
        const importLog = await this.importLogRepository.findOne({
            where: { id: importId, userId },
        });
        if (!importLog) {
            throw new common_1.NotFoundException('Import log not found');
        }
        await this.importLogRepository.remove(importLog);
        return { message: 'Import and associated transactions deleted successfully' };
    }
    async parseCSV(buffer, mappingConfig) {
        return new Promise((resolve, reject) => {
            const transactions = [];
            const stream = stream_1.Readable.from(buffer);
            stream
                .pipe((0, csv_parser_1.default)())
                .on('data', (row) => {
                try {
                    const transaction = this.mapRowToTransaction(row, mappingConfig || {});
                    if (transaction) {
                        transactions.push(transaction);
                    }
                }
                catch (error) {
                    this.logger.error('Error parsing CSV row', error instanceof Error ? error.stack : error);
                }
            })
                .on('end', () => resolve(transactions))
                .on('error', (error) => reject(error));
        });
    }
    async parseExcel(buffer, mappingConfig) {
        const workbook = xlsx.read(buffer, { type: 'buffer' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rawData = xlsx.utils.sheet_to_json(worksheet, { header: 1 });
        const { headerRowIndex, columnMap } = this.findHeaderRow(rawData);
        if (headerRowIndex === -1) {
            this.logger.warn('Could not find valid header row in Excel file');
            return [];
        }
        const transactions = [];
        for (let i = headerRowIndex + 1; i < rawData.length; i++) {
            const row = rawData[i];
            if (!row || row.length === 0)
                continue;
            const rowObj = {};
            Object.entries(columnMap).forEach(([key, index]) => {
                if (index !== undefined && row[index] !== undefined) {
                    rowObj[key] = row[index];
                }
            });
            try {
                const transaction = this.mapRowToTransaction(rowObj, mappingConfig || {});
                if (transaction) {
                    transactions.push(transaction);
                }
            }
            catch (error) {
                this.logger.error(`Error parsing Excel row ${i}`, error instanceof Error ? error.stack : error);
            }
        }
        return transactions;
    }
    findHeaderRow(data) {
        const dateTerms = ['date', 'transaction date', 'posted date', 'post date', 'txn date'];
        const amountTerms = ['amount', 'debit', 'credit', 'value', 'transaction amount', 'amt'];
        for (let i = 0; i < Math.min(data.length, 20); i++) {
            const row = data[i];
            if (!Array.isArray(row))
                continue;
            const rowStr = row.map((cell) => String(cell).toLowerCase().trim());
            const hasDate = rowStr.some((cell) => dateTerms.some((term) => cell === term || cell.includes(term)));
            const hasAmount = rowStr.some((cell) => amountTerms.some((term) => cell === term || cell.includes(term)));
            if (hasDate && hasAmount) {
                const columnMap = {};
                row.forEach((cell, index) => {
                    if (cell) {
                        columnMap[String(cell).trim()] = index;
                    }
                });
                return { headerRowIndex: i, columnMap };
            }
        }
        return { headerRowIndex: -1, columnMap: {} };
    }
    async parsePDF(buffer, user) {
        const tempFilePath = path.join(os.tmpdir(), `${(0, uuid_1.v4)()}.pdf`);
        try {
            await fs.promises.writeFile(tempFilePath, buffer);
            const result = await this.bankStatementParserService.parseStatement({
                userId: user.id,
                user,
                filePath: tempFilePath,
                processingMethod: process_statement_with_password_dto_1.StatementProcessingMethod.AI,
            });
            let suggestedAccount = null;
            if (result.accountNumberLast4 || result.bankName) {
                const match = await this.accountMatchingService.findBestMatchingAccount(user.id, {
                    accountNumberLast4: result.accountNumberLast4,
                    bankName: result.bankName,
                });
                if (match) {
                    suggestedAccount = match.account;
                }
                else if (result.accountNumberLast4 || result.bankName) {
                    suggestedAccount = {
                        isNew: true,
                        accountNumberLast4: result.accountNumberLast4,
                        bankName: result.bankName,
                        confidence: result.confidence,
                    };
                }
            }
            const transactions = result.transactions.map((tx) => ({
                date: tx.date,
                description: tx.description,
                amount: tx.amount,
                type: tx.type === 'debit' ? 'expense' : 'income',
            }));
            return {
                transactions,
                method: result.method,
                suggestedAccount,
            };
        }
        catch (error) {
            this.logger.error('PDF parsing failed', error);
            throw error;
        }
        finally {
            try {
                if (fs.existsSync(tempFilePath)) {
                    await fs.promises.unlink(tempFilePath);
                }
            }
            catch (e) {
                this.logger.warn(`Failed to delete temp file: ${tempFilePath}`, e);
            }
        }
    }
    mapRowToTransaction(row, mappingConfig) {
        const dateCol = mappingConfig.dateColumn;
        const descCol = mappingConfig.descriptionColumn;
        const amountCol = mappingConfig.amountColumn;
        const typeCol = mappingConfig.typeColumn;
        const findColumn = (possibleNames) => {
            if (possibleNames[0] && row[possibleNames[0]] !== undefined)
                return row[possibleNames[0]];
            for (const name of possibleNames) {
                if (!name)
                    continue;
                const key = Object.keys(row).find((k) => k.toLowerCase().trim() === name.toLowerCase().trim());
                if (key && row[key] !== undefined)
                    return row[key];
            }
            for (const name of possibleNames) {
                if (!name)
                    continue;
                const key = Object.keys(row).find((k) => k.toLowerCase().includes(name.toLowerCase()));
                if (key && row[key] !== undefined)
                    return row[key];
            }
            return null;
        };
        const date = findColumn([
            dateCol,
            'Date',
            'Transaction Date',
            'Posted Date',
            'Post Date',
            'Txn Date',
        ]);
        if (!date) {
            return null;
        }
        const parsedDate = this.parseDate(String(date));
        if (!parsedDate) {
            this.logger.warn(`Invalid date format: ${date}`);
            return null;
        }
        const description = findColumn([
            descCol,
            'Description',
            'Memo',
            'Details',
            'Narration',
            'Desc',
            'Transaction Description',
        ]);
        let amount = findColumn([amountCol, 'Amount', 'Transaction Amount', 'Value', 'Amt']);
        let isCredit = false;
        let isDebit = false;
        if (amount === null || amount === undefined || amount === '') {
            const debit = findColumn(['Debit', 'Dr']);
            const credit = findColumn(['Credit', 'Cr', 'Deposit']);
            if (debit !== null && debit !== undefined && debit !== '') {
                amount = debit;
                isDebit = true;
            }
            else if (credit !== null && credit !== undefined && credit !== '') {
                amount = credit;
                isCredit = true;
            }
        }
        const type = findColumn([typeCol, 'Type', 'Transaction Type', 'CR/DR']);
        if (!date || !description || amount === null || amount === undefined || amount === '') {
            return null;
        }
        let parsedAmount = parseFloat(String(amount).replace(/[$,]/g, ''));
        if (isNaN(parsedAmount)) {
            return null;
        }
        let txType = 'expense';
        if (type) {
            const typeStr = String(type).toLowerCase();
            if (typeStr.includes('income') || typeStr.includes('credit') || typeStr.includes('deposit')) {
                txType = 'income';
            }
        }
        else {
            if (isCredit) {
                txType = 'income';
            }
            else if (isDebit) {
                txType = 'expense';
            }
            else {
                if (parsedAmount < 0) {
                    txType = 'expense';
                    parsedAmount = Math.abs(parsedAmount);
                }
                else {
                    txType = 'income';
                }
            }
        }
        return {
            date: parsedDate,
            description: String(description).trim(),
            amount: parsedAmount,
            type: txType,
        };
    }
    parseDate(dateStr) {
        const trimmed = dateStr.trim();
        if (!trimmed) {
            return null;
        }
        const date = new Date(trimmed);
        if (!isNaN(date.getTime())) {
            const year = date.getFullYear();
            if (year > 2000 && year < 2100) {
                return date.toISOString().split('T')[0];
            }
        }
        const formats = [
            { regex: /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/, handler: this.handleMdyFormat.bind(this) },
            { regex: /(\d{4})-(\d{1,2})-(\d{1,2})/, handler: this.handleYmdFormat.bind(this) },
            { regex: /(\d{1,2})-(\d{1,2})-(\d{2,4})/, handler: this.handleDmyFormat.bind(this) },
        ];
        for (const format of formats) {
            const match = trimmed.match(format.regex);
            if (match) {
                const result = format.handler(match);
                if (result) {
                    return result;
                }
            }
        }
        return null;
    }
    handleMdyFormat(match) {
        const year = this.normalizeYear(parseInt(match[3]));
        const month = parseInt(match[1]);
        const day = parseInt(match[2]);
        return this.createValidDate(year, month, day);
    }
    handleYmdFormat(match) {
        const year = parseInt(match[1]);
        const month = parseInt(match[2]);
        const day = parseInt(match[3]);
        return this.createValidDate(year, month, day);
    }
    handleDmyFormat(match) {
        const year = this.normalizeYear(parseInt(match[3]));
        const month = parseInt(match[2]);
        const day = parseInt(match[1]);
        return this.createValidDate(year, month, day);
    }
    normalizeYear(year) {
        if (year < 100)
            return year + 2000;
        if (year < 1000)
            return year + 1900;
        return year;
    }
    createValidDate(year, month, day) {
        const date = new Date(year, month - 1, day);
        if (date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day) {
            return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        }
        return null;
    }
};
exports.ImportService = ImportService;
exports.ImportService = ImportService = ImportService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.ImportLog)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Account)),
    __param(3, (0, typeorm_1.InjectDataSource)()),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource,
        bank_statement_parser_service_1.BankStatementParserService,
        account_matching_service_1.AccountMatchingService])
], ImportService);
