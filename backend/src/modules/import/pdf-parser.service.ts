import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import * as fs from 'fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  StatementTable,
  extractTableFromPositionedItems,
  extractTablesFromText,
} from './pdf-table-extractor.util';

export interface PdfParseResult {
  text: string;
  numPages: number;
  metadata: any;
  isPasswordProtected: boolean;
  passwordUsed?: string;
  tables?: StatementTable[];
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
      const { text, tables, numPages, metadata } = await this.extractContent(filePath);

      return {
        text,
        numPages,
        metadata,
        isPasswordProtected: false,
        tables,
        confidence: 90, // High confidence for non-encrypted PDFs
      };
    } catch (error: any) {
      if (this.isPasswordError(error)) {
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
  async parsePdfWithPassword(filePath: string, password: string): Promise<PdfParseResult> {
    try {
      const { text, tables, numPages, metadata } = await this.extractContent(filePath, password);

      return {
        text,
        numPages,
        metadata,
        isPasswordProtected: true,
        passwordUsed: password,
        tables,
        confidence: 85, // Good confidence since we successfully parsed
      };
    } catch (error: any) {
      this.logger.error(`Password attempt failed: ${error.message}`);
      throw error;
    }
  }

  private isPasswordError(error: any): boolean {
    return (
      error.message?.toLowerCase().includes('password') ||
      error.message?.toLowerCase().includes('encrypted') ||
      error.message?.toLowerCase().includes('incorrectpassword') ||
      error.message?.toLowerCase().includes('needpassword') ||
      error.name?.toLowerCase() === 'passwordexception' ||
      error?.code === 1 || // PDFJS error code for password required
      error?.code === 2 // PDFJS error code for incorrect password
    );
  }

  /**
   * Extracts text + reconstructed tables from every page of a PDF, optionally decrypting it
   * first. Shared by parsePdf/parsePdfWithPassword so the extraction logic (and the table shape
   * it produces) only lives in one place.
   */
  private async extractContent(
    filePath: string,
    password?: string,
  ): Promise<{ text: string; tables: StatementTable[]; numPages: number; metadata: any }> {
    const dataBuffer = await fs.promises.readFile(filePath);
    const uint8Array = new Uint8Array(
      dataBuffer.buffer,
      dataBuffer.byteOffset,
      dataBuffer.byteLength,
    );

    const loadingTask = getDocument(
      password !== undefined ? { data: uint8Array, password } : { data: uint8Array },
    );
    const pdfDocument = await loadingTask.promise;

    let fullText = '';
    const tables: StatementTable[] = [];

    for (let i = 1; i <= pdfDocument.numPages; i++) {
      const page = await pdfDocument.getPage(i);
      const textContent = await page.getTextContent();
      const items = textContent.items as any[];

      let pageText = '';
      let lastY = -1;
      for (const item of items) {
        const y = item.transform[5];
        if (lastY !== -1 && Math.abs(y - lastY) > 5) {
          pageText += '\n';
        }
        pageText += item.str + ' ';
        lastY = y;
      }
      fullText += pageText.trim() + '\n\n';

      const pageTable = extractTableFromPositionedItems(items);
      if (pageTable.data.length > 0) {
        tables.push(pageTable);
      }
    }

    const metadata = await pdfDocument.getMetadata().catch(() => null);
    await pdfDocument.destroy();

    return {
      text: fullText,
      tables: tables.length > 0 ? tables : extractTablesFromText(fullText),
      numPages: pdfDocument.numPages,
      metadata: metadata?.info || null,
    };
  }
}
