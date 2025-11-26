import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import * as fs from 'fs';

const pdfParse = require('pdf-parse');

export interface PdfParseResult {
  text: string;
  numPages: number;
  metadata: any;
  isPasswordProtected: boolean;
  passwordUsed?: string;
  tables?: any[];
  confidence: number;
}

@Injectable()
export class PdfParserService {
  private readonly logger = new Logger(PdfParserService.name);

  /**
   * Parse PDF file (without password)
   * For password-protected PDFs, use PasswordHandlerService instead
   */
  async parsePdf(filePath: string): Promise<PdfParseResult> {
    try {
      const dataBuffer = await fs.promises.readFile(filePath);
      const data = await pdfParse(dataBuffer);

      return {
        text: data.text,
        numPages: data.numpages,
        metadata: data.info,
        isPasswordProtected: false,
        tables: this.extractTables(data.text),
        confidence: 90, // High confidence for non-encrypted PDFs
      };
    } catch (error: any) {
      // Check if it's a password error
      const isPasswordError =
        error.message?.includes('password') ||
        error.message?.includes('encrypted') ||
        error.message?.includes('PasswordException');

      if (isPasswordError) {
        throw new BadRequestException({
          error: 'PASSWORD_REQUIRED',
          message: 'PDF is password-protected. Please provide a password.',
          isPasswordProtected: true,
        });
      }

      this.logger.error(`Error parsing PDF: ${error.message}`, error.stack);
      throw new BadRequestException({
        error: 'PDF_PARSE_ERROR',
        message: `Failed to parse PDF: ${error.message}`,
      });
    }
  }

  /**
   * Parse PDF with specific password
   */
  async parsePdfWithPassword(
    filePath: string,
    password: string,
  ): Promise<PdfParseResult> {
    try {
      const dataBuffer = await fs.promises.readFile(filePath);

      const data = await pdfParse(dataBuffer, {
        password: password,
      });

      return {
        text: data.text,
        numPages: data.numpages,
        metadata: data.info,
        isPasswordProtected: true,
        passwordUsed: password,
        tables: this.extractTables(data.text),
        confidence: 85, // Good confidence since we successfully parsed
      };
    } catch (error: any) {
      this.logger.error(`Password attempt failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Extract tables from PDF text (basic implementation)
   * For better table extraction, consider using tabula-js or camelot
   */
  private extractTables(text: string): any[] {
    // Simple table detection - look for aligned columns
    const lines = text.split('\n');
    const tables: any[] = [];
    let currentTable: string[] = [];
    let inTable = false;

    for (const line of lines) {
      // Detect table-like lines (multiple spaces or tabs)
      const hasMultipleSpaces = line.includes('  ') || line.includes('\t');
      const hasNumbers = /\d/.test(line);

      if (hasMultipleSpaces && hasNumbers && line.trim().length > 0) {
        inTable = true;
        currentTable.push(line);
      } else if (inTable && currentTable.length > 2) {
        // End of table
        tables.push({
          rows: currentTable,
          lineCount: currentTable.length,
        });
        currentTable = [];
        inTable = false;
      } else if (!hasMultipleSpaces) {
        inTable = false;
        currentTable = [];
      }
    }

    // Add last table if exists
    if (currentTable.length > 2) {
      tables.push({
        rows: currentTable,
        lineCount: currentTable.length,
      });
    }

    return tables;
  }
}
