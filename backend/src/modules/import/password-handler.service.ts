import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { User } from '@/database/entities/user.entity';
import { PasswordGeneratorService } from './password-generator.service';
import * as fs from 'fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

export interface PasswordUnlockOptions {
  userPassword?: string;
  storedPassword?: string;
  passwordHints?: string[];
  user?: User;
  accountName?: string;
  enableAutoGeneration: boolean;
  maxAttempts?: number;
}

export interface PasswordUnlockResult {
  text: string;
  tables?: any[];
  numPages: number;
  passwordUsed?: string;
  attemptsCount: number;
  metadata?: any;
}

@Injectable()
export class PasswordHandlerService {
  private readonly logger = new Logger(PasswordHandlerService.name);

  constructor(
    private readonly passwordGeneratorService: PasswordGeneratorService,
  ) {}

  /**
   * Attempt to unlock and parse a password-protected PDF
   * Clear priority: user password → stored password → auto-generated passwords
   */
  async attemptUnlock(
    filePath: string,
    options: PasswordUnlockOptions,
  ): Promise<PasswordUnlockResult> {
    const maxAttempts = options.maxAttempts || 20;
    const passwords = this.buildPasswordList(options, maxAttempts);

    this.logger.log(
      `Attempting to unlock PDF with ${passwords.length} password candidates (max: ${maxAttempts})`,
    );

    // Cache file buffer to avoid reading file multiple times
    // Convert Buffer to Uint8Array for pdfjs-dist
    const fileBuffer = await fs.promises.readFile(filePath);
    const uint8Array = new Uint8Array(fileBuffer.buffer, fileBuffer.byteOffset, fileBuffer.byteLength);

    let lastError: any;
    let attemptsCount = 0;

    // Try each password
    for (const passwordInfo of passwords) {
      attemptsCount++;

      try {
        this.logger.debug(
          `Password attempt ${attemptsCount}/${passwords.length}: ${passwordInfo.source}`,
        );

        // Load PDF with password using pdfjs-dist
        const loadingTask = getDocument({
          data: uint8Array,
          password: passwordInfo.password,
        });

        const pdfDocument = await loadingTask.promise;

        // Extract text from all pages with better formatting
        let fullText = '';
        const tables = [];

        for (let i = 1; i <= pdfDocument.numPages; i++) {
          const page = await pdfDocument.getPage(i);
          const textContent = await page.getTextContent();

          // Extract text with positioning for better table detection
          const items = textContent.items as any[];
          let pageText = '';
          let lastY = -1;

          for (const item of items) {
            const y = item.transform[5];

            // Add newline if Y position changed significantly (new line)
            if (lastY !== -1 && Math.abs(y - lastY) > 5) {
              pageText += '\n';
            }

            pageText += item.str + ' ';
            lastY = y;
          }

          fullText += pageText.trim() + '\n\n';

          // Try to extract table-like structures
          const pageTable = this.extractTableFromStructuredText(items);
          if (pageTable.length > 0) {
            tables.push({ page: i, rows: pageTable });
          }
        }

        // Get metadata
        const metadata = await pdfDocument.getMetadata().catch(() => null);

        // Clean up
        await pdfDocument.destroy();

        this.logger.log(
          `✅ PDF unlocked successfully with password from: ${passwordInfo.source} (attempt ${attemptsCount})`,
        );

        return {
          text: fullText,
          tables: tables.length > 0 ? tables : this.extractTablesFromText(fullText),
          numPages: pdfDocument.numPages,
          passwordUsed: passwordInfo.password,
          attemptsCount,
          metadata: metadata?.info || null,
        };
      } catch (error) {
        lastError = error;

        // Log the error details for debugging
        this.logger.debug(
          `Error details - Type: ${error?.name}, Code: ${error?.code}, Message: ${error?.message}`,
        );

        // Check if error is password-related
        if (!this.isPasswordError(error)) {
          // Non-password error - stop trying passwords
          this.logger.warn(
            `Non-password error encountered: ${error.message}. Stopping password attempts.`,
          );
          throw error;
        }

        // Continue to next password
        this.logger.debug(
          `Password-related error, trying next password. Source: ${passwordInfo.source}`,
        );
      }
    }

    // All passwords failed
    this.logger.warn(
      `Failed to unlock PDF after ${attemptsCount} attempts`,
    );

    throw new BadRequestException({
      error: 'INVALID_PASSWORD',
      message:
        options.userPassword
          ? 'The provided password is incorrect. Please verify and try again.'
          : `Failed to unlock PDF with ${attemptsCount} auto-generated password attempts. Please provide the correct password manually.`,
      attemptsCount,
      isPasswordProtected: true,
    });
  }

  /**
   * Build password list with clear priority:
   * 1. User-provided password (highest priority)
   * 2. Stored password from account
   * 3. Password hints
   * 4. Auto-generated passwords from user data (if enabled)
   */
  private buildPasswordList(
    options: PasswordUnlockOptions,
    maxAttempts: number,
  ): Array<{ password: string; source: string }> {
    const passwords: Array<{ password: string; source: string }> = [];

    // Priority 1: User explicitly provided password
    if (options.userPassword && options.userPassword.trim()) {
      passwords.push({
        password: options.userPassword,
        source: 'User-provided password',
      });
    }

    // Priority 2: Stored password from account
    if (options.storedPassword && options.storedPassword.trim()) {
      passwords.push({
        password: options.storedPassword,
        source: 'Stored password from account',
      });
    }

    // Priority 3: Password hints
    if (options.passwordHints && options.passwordHints.length > 0) {
      options.passwordHints
        .filter((hint) => hint && hint.trim())
        .forEach((hint, index) => {
          passwords.push({
            password: hint,
            source: `Password hint #${index + 1}`,
          });
        });
    }

    // Priority 4: Auto-generated passwords (only if enabled and no user password)
    if (options.enableAutoGeneration && !options.userPassword && options.user) {
      const generatedPasswords =
        this.passwordGeneratorService.generateCommonPasswords(
          options.user,
          options.accountName,
          options.user.dateOfBirth,
        );

      // Calculate how many auto-generated passwords to include
      const remainingSlots = maxAttempts - passwords.length;
      const autoGenCount = Math.min(remainingSlots, generatedPasswords.length);

      generatedPasswords
        .slice(0, autoGenCount)
        .forEach((candidate) => {
          passwords.push({
            password: candidate.password,
            source: candidate.source,
          });
        });

      this.logger.debug(
        `Added ${autoGenCount} auto-generated passwords (${generatedPasswords.length} total available)`,
      );
    }

    // Remove duplicates while preserving priority order
    const seen = new Set<string>();
    const uniquePasswords = passwords.filter((p) => {
      if (seen.has(p.password)) {
        return false;
      }
      seen.add(p.password);
      return true;
    });

    // Limit to max attempts
    return uniquePasswords.slice(0, maxAttempts);
  }

  /**
   * Check if error is password-related
   * Updated for pdfjs-dist error messages
   */
  private isPasswordError(error: any): boolean {
    const errorMessage = error?.message?.toLowerCase() || '';
    const errorName = error?.name?.toLowerCase() || '';

    // pdfjs-dist specific error patterns
    return (
      errorMessage.includes('password') ||
      errorMessage.includes('encrypted') ||
      errorMessage.includes('invalid password') ||
      errorMessage.includes('no password given') ||
      errorMessage.includes('incorrectpassword') ||
      errorMessage.includes('needpassword') ||
      errorMessage.includes('passwordprotected') ||
      errorName === 'passwordexception' ||
      error?.code === 1 || // PDFJS error code for password required
      error?.code === 2    // PDFJS error code for incorrect password
    );
  }

  /**
   * Extract table from structured PDF text using positioning
   */
  private extractTableFromStructuredText(items: any[]): string[][] {
    const table: string[][] = [];
    const rows = new Map<number, Map<number, string>>();

    // Group items by Y position (rows) and X position (columns)
    for (const item of items) {
      const x = Math.round(item.transform[4] / 10) * 10; // Round X to nearest 10
      const y = Math.round(item.transform[5] / 10) * 10; // Round Y to nearest 10
      const text = item.str.trim();

      if (!text) continue;

      if (!rows.has(y)) {
        rows.set(y, new Map());
      }

      const row = rows.get(y);
      if (row.has(x)) {
        row.set(x, row.get(x) + ' ' + text);
      } else {
        row.set(x, text);
      }
    }

    // Convert to array and sort by Y (top to bottom)
    const sortedRows = Array.from(rows.entries()).sort((a, b) => b[0] - a[0]);

    // Convert each row to array and sort columns by X (left to right)
    for (const [, rowMap] of sortedRows) {
      const sortedCols = Array.from(rowMap.entries()).sort((a, b) => a[0] - b[0]);
      const rowArray = sortedCols.map(([, text]) => text);

      // Only include rows with multiple columns (likely part of a table)
      if (rowArray.length >= 2) {
        table.push(rowArray);
      }
    }

    return table;
  }

  /**
   * Extract tables from PDF text (simple implementation)
   */
  private extractTablesFromText(text: string): any[] {
    // Simple table extraction: look for rows with multiple columns separated by whitespace
    const lines = text.split('\n');
    const tables: any[] = [];
    let currentTable: string[][] = [];

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        if (currentTable.length > 0) {
          tables.push({ rows: currentTable });
          currentTable = [];
        }
        continue;
      }

      // Split by multiple spaces (potential table columns)
      const columns = trimmed.split(/\s{2,}/);
      if (columns.length > 1) {
        currentTable.push(columns);
      } else if (currentTable.length > 0) {
        // End of table
        tables.push({ rows: currentTable });
        currentTable = [];
      }
    }

    if (currentTable.length > 0) {
      tables.push({ rows: currentTable });
    }

    return tables;
  }

  /**
   * Validate if password meets minimum criteria
   */
  isValidPassword(password: string): boolean {
    return password && password.length > 0 && password.length <= 128;
  }
}
