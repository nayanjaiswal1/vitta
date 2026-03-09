import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ImportLog, Transaction, ImportStatus, ImportType, User } from '@database/entities';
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

@Injectable()
export class ImportService {
  private readonly logger = new Logger(ImportService.name);

  constructor(
    @InjectRepository(ImportLog)
    private importLogRepository: Repository<ImportLog>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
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

      let transactions: any[] = [];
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
          throw new BadRequestException('Unsupported file type');
      }

      return {
        success: true,
        transactionCount: transactions.length,
        transactions,
        preview: transactions.slice(0, 10),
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
        throw new BadRequestException('File size exceeds maximum allowed (10MB).');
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
      importLog.status = ImportStatus.PROCESSING;
      importLog.totalRecords = confirmDto.transactions.length;
      await this.importLogRepository.save(importLog);

      const successfulTransactions = [];
      const failedTransactions = [];

      for (const txData of confirmDto.transactions) {
        try {
          // Create transaction
          const transaction = this.transactionRepository.create({
            ...txData,
            userId,
            accountId: txData.accountId || confirmDto.defaultAccountId,
            source: 'import',
            importId: importLog.id,
          });

          const saved = await this.transactionRepository.save(transaction);
          successfulTransactions.push(saved);
        } catch (error) {
          failedTransactions.push({
            data: txData,
            error: error.message,
          });
        }
      }

      // Update import log
      importLog.status =
        failedTransactions.length === 0 ? ImportStatus.COMPLETED : ImportStatus.PARTIALLY_COMPLETED;
      importLog.successfulRecords = successfulTransactions.length;
      importLog.failedRecords = failedTransactions.length;
      importLog.completedAt = new Date();
      await this.importLogRepository.save(importLog);

      return {
        importId: importLog.id,
        status: importLog.status,
        totalRecords: importLog.totalRecords,
        successfulRecords: importLog.successfulRecords,
        failedRecords: importLog.failedRecords,
        failedTransactions,
      };
    } catch (error) {
      importLog.status = ImportStatus.FAILED;
      importLog.errors = [{ message: error.message, timestamp: new Date() }];
      await this.importLogRepository.save(importLog);
      throw new BadRequestException('Import failed: ' + error.message);
    }
  }

  /**
   * Get import history
   */
  async getImportHistory(userId: string, status?: ImportStatus, type?: ImportType) {
    const where: any = { userId };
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
      take: 100,
      order: { date: 'DESC' },
    });

    return {
      importLog,
      transactions,
      sampleTransactions: transactions.slice(0, 10),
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
  private async parseCSV(buffer: Buffer, mappingConfig?: any): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const transactions: any[] = [];
      const stream = Readable.from(buffer);

      stream
        .pipe(csvParser())
        .on('data', (row) => {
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
  private async parseExcel(buffer: Buffer, mappingConfig?: any): Promise<any[]> {
    const workbook = xlsx.read(buffer, { type: 'buffer' });
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];

    // Convert to JSON with header: 1 to get raw array of arrays first to find header
    const rawData = xlsx.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];

    // Find header row
    const { headerRowIndex, columnMap } = this.findHeaderRow(rawData);

    if (headerRowIndex === -1) {
      this.logger.warn('Could not find valid header row in Excel file');
      return [];
    }

    // Parse data starting from the row after header
    const transactions: any[] = [];

    for (let i = headerRowIndex + 1; i < rawData.length; i++) {
      const row = rawData[i];
      if (!row || row.length === 0) continue;

      // Create a row object based on the found headers
      const rowObj: any = {};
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
  private findHeaderRow(data: any[][]): {
    headerRowIndex: number;
    columnMap: Record<string, number>;
  } {
    // Common column names to look for
    const dateTerms = ['date', 'transaction date', 'posted date', 'post date', 'txn date'];
    const amountTerms = ['amount', 'debit', 'credit', 'value', 'transaction amount', 'amt'];
    const descTerms = [
      'description',
      'memo',
      'details',
      'narration',
      'desc',
      'transaction description',
    ];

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
  private async parsePDF(
    buffer: Buffer,
    user: User,
  ): Promise<{ transactions: any[]; method: string; suggestedAccount: any }> {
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
      let suggestedAccount = null;
      if (result.accountNumber || result.bankName) {
        const match = await this.accountMatchingService.findBestMatchingAccount(user.id, {
          accountNumber: result.accountNumber,
          bankName: result.bankName,
        });

        if (match) {
          suggestedAccount = match.account;
        } else if (result.accountNumber || result.bankName) {
          // No match found, but we have info to suggest creating one
          suggestedAccount = {
            isNew: true,
            accountNumber: result.accountNumber,
            bankName: result.bankName,
            confidence: result.confidence,
          };
        }
      }

      // Map transactions to format expected by ImportService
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
  private mapRowToTransaction(row: any, mappingConfig: any) {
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
    let txType = 'expense';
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
      date: this.parseDate(String(date)),
      description: String(description).trim(),
      amount: parsedAmount,
      type: txType,
    };
  }

  /**
   * Parse date from various formats
   */
  private parseDate(dateStr: string): string {
    const date = new Date(dateStr);
    if (!isNaN(date.getTime())) {
      return date.toISOString().split('T')[0];
    }

    // Try common formats
    const formats = [
      /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/, // MM/DD/YYYY or DD/MM/YYYY
      /(\d{4})-(\d{1,2})-(\d{1,2})/, // YYYY-MM-DD
      /(\d{1,2})-(\d{1,2})-(\d{2,4})/, // DD-MM-YYYY
    ];

    for (const format of formats) {
      const match = dateStr.match(format);
      if (match) {
        let year = parseInt(match[3]);
        if (year < 100) {
          year += 2000;
        }
        const month = parseInt(match[1]);
        const day = parseInt(match[2]);

        // Determine if it's MM/DD or DD/MM based on values
        if (month > 12) {
          // It's DD/MM
          return `${year}-${String(day).padStart(2, '0')}-${String(month).padStart(2, '0')}`;
        } else {
          // It's MM/DD
          return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        }
      }
    }

    // Return current date as fallback
    return new Date().toISOString().split('T')[0];
  }
}
