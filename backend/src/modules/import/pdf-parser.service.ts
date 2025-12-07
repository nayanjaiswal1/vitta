import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import * as fs from 'fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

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
      // Convert Buffer to Uint8Array for pdfjs-dist
      const uint8Array = new Uint8Array(
        dataBuffer.buffer,
        dataBuffer.byteOffset,
        dataBuffer.byteLength,
      );

      const loadingTask = getDocument({
        data: uint8Array,
      });

      const pdfDocument = await loadingTask.promise;

      // Extract text from all pages
      let fullText = '';
      for (let i = 1; i <= pdfDocument.numPages; i++) {
        const page = await pdfDocument.getPage(i);
        const textContent = await page.getTextContent();

        const items = textContent.items as any[];
        let pageText = '';
        let lastY = -1;

        for (const item of items) {
          const y = item.transform[5];

          // Add newline if Y position changed significantly
          if (lastY !== -1 && Math.abs(y - lastY) > 5) {
            pageText += '\n';
          }

          pageText += item.str + ' ';
          lastY = y;
        }

        fullText += pageText.trim() + '\n\n';
      }

      // Get metadata
      const metadata = await pdfDocument.getMetadata().catch(() => null);

      // Clean up
      await pdfDocument.destroy();

      return {
        text: fullText,
        numPages: pdfDocument.numPages,
        metadata: metadata?.info || null,
        isPasswordProtected: false,
        tables: this.extractTables(fullText),
        confidence: 90, // High confidence for non-encrypted PDFs
      };
    } catch (error: any) {
      // Check if it's a password error
      const isPasswordError =
        error.message?.toLowerCase().includes('password') ||
        error.message?.toLowerCase().includes('encrypted') ||
        error.message?.toLowerCase().includes('incorrectpassword') ||
        error.message?.toLowerCase().includes('needpassword') ||
        error.name?.toLowerCase() === 'passwordexception' ||
        error?.code === 1 || // PDFJS error code for password required
        error?.code === 2; // PDFJS error code for incorrect password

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
  async parsePdfWithPassword(filePath: string, password: string): Promise<PdfParseResult> {
    try {
      const dataBuffer = await fs.promises.readFile(filePath);
      // Convert Buffer to Uint8Array for pdfjs-dist
      const uint8Array = new Uint8Array(
        dataBuffer.buffer,
        dataBuffer.byteOffset,
        dataBuffer.byteLength,
      );

      const loadingTask = getDocument({
        data: uint8Array,
        password: password,
      });

      const pdfDocument = await loadingTask.promise;

      // Extract text from all pages
      let fullText = '';
      for (let i = 1; i <= pdfDocument.numPages; i++) {
        const page = await pdfDocument.getPage(i);
        const textContent = await page.getTextContent();

        const items = textContent.items as any[];
        let pageText = '';
        let lastY = -1;

        for (const item of items) {
          const y = item.transform[5];

          // Add newline if Y position changed significantly
          if (lastY !== -1 && Math.abs(y - lastY) > 5) {
            pageText += '\n';
          }

          pageText += item.str + ' ';
          lastY = y;
        }

        fullText += pageText.trim() + '\n\n';
      }

      // Get metadata
      const metadata = await pdfDocument.getMetadata().catch(() => null);

      // Clean up
      await pdfDocument.destroy();

      return {
        text: fullText,
        numPages: pdfDocument.numPages,
        metadata: metadata?.info || null,
        isPasswordProtected: true,
        passwordUsed: password,
        tables: this.extractTables(fullText),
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
