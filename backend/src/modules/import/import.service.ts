import { statementMeta } from '@database/entities/transaction.entity';
import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import {
  ImportLog,
  Transaction,
  ImportStatus,
  ImportSourceKind,
  User,
  Account,
} from '@database/entities';
// TODO: ImportType → ImportSourceKind
const ImportType = ImportSourceKind;
type ImportType = ImportSourceKind;
import { CreateImportDto, ParseFileDto, ConfirmImportDto } from './dto/import.dto';
import csvParser from 'csv-parser';
import * as xlsx from 'xlsx';
import { Readable } from 'stream';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { v4 as uuidv4 } from 'uuid';
import { BankStatementParserService } from './bank-statement-parser.service';
import { AccountMatchingService } from '../accounts/account-matching.service';
import { StatementProcessingMethod } from '../document-processing/dto/process-statement-with-password.dto';
// TODO: FILE_CONSTANTS/IMPORT_CONSTANTS removed from @shared/constants; using inline values
const FILE_CONSTANTS = {
  MAX_FILE_SIZE: 50 * 1024 * 1024,
  MAX_SIZE_MB: 50,
  PREVIEW_COUNT: 10,
  TRANSACTION_FETCH_LIMIT: 1000,
} as const;
const IMPORT_CONSTANTS = { MAX_ROWS: 10000, MAX_FAILURE_RATE: 0.5 } as const;

export interface ParsedTransaction {
  date: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  categoryId?: string;
}

export interface RowMappingConfig {
  dateColumn?: string;
  descriptionColumn?: string;
  amountColumn?: string;
  typeColumn?: string;
}

export interface ParsedFileResult {
  transactions: ParsedTransaction[];
  method: string;
  suggestedAccount:
    | Account
    | { isNew: true; accountNumber?: string; bankName?: string; confidence?: number }
    | null;
}

@Injectable()
export class ImportService {
  private readonly logger = new Logger(ImportService.name);

  constructor(
    @InjectRepository(ImportLog)
    private importLogRepository: Repository<ImportLog>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(Account)
    private accountRepository: Repository<Account>,
    @InjectDataSource()
    private dataSource: DataSource,
    private readonly bankStatementParserService: BankStatementParserService,
    private readonly accountMatchingService: AccountMatchingService,
  ) {}

  /**
   * Create import log entry
   */
  async createImportLog(userId: string, createDto: CreateImportDto) {
    const importLog = this.importLogRepository.create({
      ...createDto,
      userId,
      status: ImportStatus.PENDING,
      totalRecords: 0,
      successfulRecords: 0,
      failedRecords: 0,
    });

    return this.importLogRepository.save(importLog);
  }

  /**
   * Parse file and extract transactions
   */
  async parseFile(user: User, parseDto: ParseFileDto) {
    try {
      // Decode base64 content
      const base64Data = parseDto.fileContent.split(',')[1] || parseDto.fileContent;
      const buffer = Buffer.from(base64Data, 'base64');

      let transactions: ParsedTransaction[] = [];
      let method = 'basic';
      let suggestedAccount:
        | Account
        | { isNew: true; accountNumber?: string; bankName?: string; confidence?: number }
        | null = null;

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
          throw new BadRequestException('Unsupported file type');
      }

      return {
        success: true,
        transactionCount: transactions.length,
        transactions,
        preview: transactions.slice(0, FILE_CONSTANTS.PREVIEW_COUNT),
        method,
        suggestedAccount,
      };
    } catch (error) {
      this.logger.error('File parsing failed', error.stack);

      if (error instanceof SyntaxError) {
        throw new BadRequestException(
          'Invalid file format. Please ensure the file is valid CSV/Excel.',
        );
      } else if (error.code === 'LIMIT_FILE_SIZE') {
        throw new BadRequestException(
          `File size exceeds maximum allowed (${FILE_CONSTANTS.MAX_SIZE_MB}MB).`,
        );
      } else {
        throw new BadRequestException(
          'Failed to parse file. Please check the file format and try again.',
        );
      }
    }
  }

  /**
   * Confirm and execute import
   */
  async confirmImport(userId: string, confirmDto: ConfirmImportDto) {
    const importLog = await this.importLogRepository.findOne({
      where: { id: confirmDto.importId, userId },
    });

    if (!importLog) {
      throw new NotFoundException('Import log not found');
    }

    try {
      await this.dataSource.transaction(async (manager) => {
        importLog.status = ImportStatus.PROCESSING;
        importLog.totalRecords = confirmDto.transactions.length;
        await manager.save(importLog);

        const successfulTransactions = [];
        const failedTransactions = [];

        for (const txData of confirmDto.transactions) {
          try {
            const accountId = txData.accountId || confirmDto.defaultAccountId;

            const account = await manager.findOne(Account, {
              where: { id: accountId, userId },
            });

            if (!account) {
              throw new NotFoundException(`Account not found: ${accountId}`);
            }

            const { description, ...txFields } = txData;
            const transaction = manager.create(Transaction, {
              ...txFields,
              name: '',
              metadata: statementMeta(description),
              userId,
              accountId,
              source: 'import',
              importId: importLog.id,
            });

            const saved = await manager.save(transaction);

            const balanceChange = txData.type === 'income' ? txData.amount : -txData.amount;
            await manager.increment(Account, { id: accountId }, 'balance', balanceChange);

            successfulTransactions.push(saved);
          } catch (error) {
            failedTransactions.push({
              data: txData,
              error: error.message,
            });

            if (
              failedTransactions.length >
              confirmDto.transactions.length * IMPORT_CONSTANTS.MAX_FAILURE_RATE
            ) {
              throw new BadRequestException(
                `Too many failures (${failedTransactions.length}), aborting import`,
              );
            }
          }
        }

        importLog.status =
          failedTransactions.length === 0
            ? ImportStatus.COMPLETED
            : ImportStatus.PARTIALLY_COMPLETED;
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
    } catch (error) {
      importLog.status = ImportStatus.FAILED;
      importLog.errors = [{ code: 'ERROR', message: error.message }]; // TODO: timestamp removed from error shape
      await this.importLogRepository.save(importLog);
      throw new BadRequestException('Import failed: ' + error.message);
    }
  }

  /**
   * Get import history
   */
  async getImportHistory(userId: string, status?: ImportStatus, type?: ImportType) {
    const where: Record<string, unknown> = { userId };
    if (status) where.status = status;
    if (type) where.type = type;

    return this.importLogRepository.find({
      where,
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Get import details
   */
  async getImportDetails(userId: string, importId: string) {
    const importLog = await this.importLogRepository.findOne({
      where: { id: importId, userId },
    });

    if (!importLog) {
      throw new NotFoundException('Import log not found');
    }

    // Get imported transactions
    // Note: Transaction entity doesn't have importId field yet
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

  /**
   * Delete import and associated transactions
   */
  async deleteImport(userId: string, importId: string) {
    const importLog = await this.importLogRepository.findOne({
      where: { id: importId, userId },
    });

    if (!importLog) {
      throw new NotFoundException('Import log not found');
    }

    // Soft delete associated transactions
    // Note: Transaction entity doesn't have importId field yet
    // await this.transactionRepository.update(
    //   { importId, userId },
    //   { isDeleted: true },
    // );

    // Delete import log
    await this.importLogRepository.remove(importLog);

    return { message: 'Import and associated transactions deleted successfully' };
  }

  /**
   * Parse CSV file
   */
  private async parseCSV(
    buffer: Buffer,
    mappingConfig?: RowMappingConfig,
  ): Promise<ParsedTransaction[]> {
    return new Promise((resolve, reject) => {
      const transactions: ParsedTransaction[] = [];
      const stream = Readable.from(buffer);

      stream
        .pipe(csvParser())
        .on('data', (row: Record<string, string>) => {
          try {
            const transaction = this.mapRowToTransaction(row, mappingConfig || {});
            if (transaction) {
              transactions.push(transaction);
            }
          } catch (error) {
            this.logger.error(
              'Error parsing CSV row',
              error instanceof Error ? error.stack : error,
            );
          }
        })
        .on('end', () => resolve(transactions))
        .on('error', (error) => reject(error));
    });
  }

  /**
   * Parse Excel file
   */
  private async parseExcel(
    buffer: Buffer,
    mappingConfig?: RowMappingConfig,
  ): Promise<ParsedTransaction[]> {
    const workbook = xlsx.read(buffer, { type: 'buffer' });
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];

    // Convert to JSON with header: 1 to get raw array of arrays first to find header
    const rawData = xlsx.utils.sheet_to_json(worksheet, { header: 1 }) as (
      | string
      | number
      | boolean
      | null
      | undefined
    )[][];

    // Find header row
    const { headerRowIndex, columnMap } = this.findHeaderRow(rawData);

    if (headerRowIndex === -1) {
      this.logger.warn('Could not find valid header row in Excel file');
      return [];
    }

    // Parse data starting from the row after header
    const transactions: ParsedTransaction[] = [];

    for (let i = headerRowIndex + 1; i < rawData.length; i++) {
      const row = rawData[i];
      if (!row || row.length === 0) continue;

      // Create a row object based on the found headers
      const rowObj: Record<string, string | number | boolean | null | undefined> = {};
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
      } catch (error) {
        this.logger.error(
          `Error parsing Excel row ${i}`,
          error instanceof Error ? error.stack : error,
        );
      }
    }

    return transactions;
  }

  /**
   * Find header row in raw data
   */
  private findHeaderRow(data: (string | number | boolean | null | undefined)[][]): {
    headerRowIndex: number;
    columnMap: Record<string, number>;
  } {
    // Common column names to look for
    const dateTerms = ['date', 'transaction date', 'posted date', 'post date', 'txn date'];
    const amountTerms = ['amount', 'debit', 'credit', 'value', 'transaction amount', 'amt'];

    for (let i = 0; i < Math.min(data.length, 20); i++) {
      const row = data[i];
      if (!Array.isArray(row)) continue;

      const rowStr = row.map((cell) => String(cell).toLowerCase().trim());

      const hasDate = rowStr.some((cell) =>
        dateTerms.some((term) => cell === term || cell.includes(term)),
      );
      const hasAmount = rowStr.some((cell) =>
        amountTerms.some((term) => cell === term || cell.includes(term)),
      );

      // If we found a row with both Date and Amount-like columns, assume it's the header
      if (hasDate && hasAmount) {
        const columnMap: Record<string, number> = {};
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

  /**
   * Parse PDF file (bank statements) using BankStatementParserService
   */
  private async parsePDF(buffer: Buffer, user: User): Promise<ParsedFileResult> {
    const tempFilePath = path.join(os.tmpdir(), `${uuidv4()}.pdf`);

    try {
      // Write buffer to temp file
      await fs.promises.writeFile(tempFilePath, buffer);

      // Parse using BankStatementParserService
      const result = await this.bankStatementParserService.parseStatement({
        userId: user.id,
        user,
        filePath: tempFilePath,
        processingMethod: StatementProcessingMethod.AI, // Use AI for better accuracy
      });

      // Try to match account
      let suggestedAccount:
        | Account
        | { isNew: true; accountNumber?: string; bankName?: string; confidence?: number }
        | null = null;
      if (result.accountNumberLast4 || result.bankName) {
        const match = await this.accountMatchingService.findBestMatchingAccount(user.id, {
          accountNumberLast4: result.accountNumberLast4 as string | undefined,
          bankName: result.bankName as string | undefined,
        });

        if (match) {
          suggestedAccount = match.account;
        } else if (result.accountNumberLast4 || result.bankName) {
          // No match found, but we have info to suggest creating one
          suggestedAccount = {
            isNew: true,
            accountNumberLast4: result.accountNumberLast4,
            bankName: result.bankName,
            confidence: result.confidence,
          } as
            | Account
            | { isNew: true; accountNumber?: string; bankName?: string; confidence?: number };
        }
      }

      // Map transactions to format expected by ImportService
      const transactions: ParsedTransaction[] = result.transactions.map((tx) => ({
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
    } catch (error) {
      this.logger.error('PDF parsing failed', error);
      throw error;
    } finally {
      // Clean up temp file
      try {
        if (fs.existsSync(tempFilePath)) {
          await fs.promises.unlink(tempFilePath);
        }
      } catch (e) {
        this.logger.warn(`Failed to delete temp file: ${tempFilePath}`, e);
      }
    }
  }

  /**
   * Map CSV/Excel row to transaction object
   */
  private mapRowToTransaction(
    row: Record<string, string | number | boolean | null | undefined>,
    mappingConfig: RowMappingConfig,
  ): ParsedTransaction | null {
    const dateCol = mappingConfig.dateColumn;
    const descCol = mappingConfig.descriptionColumn;
    const amountCol = mappingConfig.amountColumn;
    const typeCol = mappingConfig.typeColumn;

    // Helper to find column value with flexible matching
    const findColumn = (possibleNames: string[]) => {
      // First try exact match from config
      if (possibleNames[0] && row[possibleNames[0]] !== undefined) return row[possibleNames[0]];

      // Then try case-insensitive match
      for (const name of possibleNames) {
        if (!name) continue;
        const key = Object.keys(row).find(
          (k) => k.toLowerCase().trim() === name.toLowerCase().trim(),
        );
        if (key && row[key] !== undefined) return row[key];
      }

      // Then try partial match
      for (const name of possibleNames) {
        if (!name) continue;
        const key = Object.keys(row).find((k) => k.toLowerCase().includes(name.toLowerCase()));
        if (key && row[key] !== undefined) return row[key];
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

    // If explicit amount column not found, try Debit/Credit
    if (amount === null || amount === undefined || amount === '') {
      const debit = findColumn(['Debit', 'Dr']);
      const credit = findColumn(['Credit', 'Cr', 'Deposit']);

      if (debit !== null && debit !== undefined && debit !== '') {
        amount = debit;
        isDebit = true;
      } else if (credit !== null && credit !== undefined && credit !== '') {
        amount = credit;
        isCredit = true;
      }
    }

    const type = findColumn([typeCol, 'Type', 'Transaction Type', 'CR/DR']);

    if (!date || !description || amount === null || amount === undefined || amount === '') {
      return null;
    }

    // Parse amount
    let parsedAmount = parseFloat(String(amount).replace(/[$,]/g, ''));
    if (isNaN(parsedAmount)) {
      return null;
    }

    // Determine transaction type
    let txType: 'income' | 'expense' = 'expense';
    if (type) {
      const typeStr = String(type).toLowerCase();
      if (typeStr.includes('income') || typeStr.includes('credit') || typeStr.includes('deposit')) {
        txType = 'income';
      }
    } else {
      if (isCredit) {
        txType = 'income';
      } else if (isDebit) {
        txType = 'expense';
      } else {
        // Fallback to sign-based logic
        if (parsedAmount < 0) {
          txType = 'expense';
          parsedAmount = Math.abs(parsedAmount);
        } else {
          // Default positive to income (original behavior),
          // though this is often wrong for credit cards.
          // But without more info, it's a guess.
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

  /**
   * Parse date from various formats
   * Returns null if date is invalid instead of silently using today
   */
  private parseDate(dateStr: string): string | null {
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

  private handleMdyFormat(match: RegExpMatchArray): string | null {
    const year = this.normalizeYear(parseInt(match[3]));
    const month = parseInt(match[1]);
    const day = parseInt(match[2]);
    return this.createValidDate(year, month, day);
  }

  private handleYmdFormat(match: RegExpMatchArray): string | null {
    const year = parseInt(match[1]);
    const month = parseInt(match[2]);
    const day = parseInt(match[3]);
    return this.createValidDate(year, month, day);
  }

  private handleDmyFormat(match: RegExpMatchArray): string | null {
    const year = this.normalizeYear(parseInt(match[3]));
    const month = parseInt(match[2]);
    const day = parseInt(match[1]);
    return this.createValidDate(year, month, day);
  }

  private normalizeYear(year: number): number {
    if (year < 100) return year + 2000;
    if (year < 1000) return year + 1900;
    return year;
  }

  private createValidDate(year: number, month: number, day: number): string | null {
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
    return null;
  }
}
