import { Injectable } from '@nestjs/common';
import { PdfParseResult } from '../pdf-parser.service';
import { NormalizedStatementDocument, StatementFileType } from './statement-parsing.types';

@Injectable()
export class StatementNormalizerService {
  normalizePdf(filePath: string, pdfData: PdfParseResult): NormalizedStatementDocument {
    const extractedText = pdfData.text || '';

    return {
      filePath,
      fileType: this.detectFileType(filePath, extractedText),
      extractedText,
      tables: pdfData.tables as Array<{ data?: Array<{ cells: string[] }> }> | undefined,
      pageCount: pdfData.numPages,
      metadata: (pdfData.metadata as Record<string, unknown>) || undefined,
      layoutFingerprint: this.buildLayoutFingerprint(extractedText, pdfData.tables),
      expectedTransactionRows: this.estimateTransactionRows(extractedText, pdfData.tables),
      hasEmbeddedText: extractedText.trim().length > 0,
      ocrConfidence: pdfData.confidence,
      detectedCurrency: this.detectCurrency(extractedText),
    };
  }

  private detectFileType(filePath: string, extractedText: string): StatementFileType {
    const normalizedPath = filePath.toLowerCase();

    if (normalizedPath.endsWith('.csv')) {
      return 'csv';
    }

    if (normalizedPath.endsWith('.xlsx') || normalizedPath.endsWith('.xls')) {
      return 'xlsx';
    }

    if (
      normalizedPath.endsWith('.png') ||
      normalizedPath.endsWith('.jpg') ||
      normalizedPath.endsWith('.jpeg') ||
      normalizedPath.endsWith('.webp')
    ) {
      return 'image';
    }

    if (normalizedPath.endsWith('.pdf')) {
      return extractedText.trim().length > 0 ? 'pdf' : 'scanned-pdf';
    }

    return 'unknown';
  }

  private buildLayoutFingerprint(extractedText: string, tables?: unknown[]): string {
    const firstLines = extractedText
      .split(/\r?\n/)
      .map((line) => line.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 8)
      .join('|');

    return `${tables?.length || 0}:${firstLines.slice(0, 240)}`;
  }

  private estimateTransactionRows(extractedText: string, tables?: unknown[]): number {
    const tableRows = (tables || []).reduce<number>((count, table: any) => {
      const rows = table?.data?.length || 0;
      return count + Math.max(0, rows - 1);
    }, 0);

    if (tableRows > 0) {
      return tableRows;
    }

    const lineMatches = extractedText.match(/\b\d{1,2}[\/\-]\d{1,2}[\/\-](?:\d{2}|\d{4})\b/g);
    return lineMatches?.length || 0;
  }

  private detectCurrency(extractedText: string): string | undefined {
    if (/[₹]|INR\b/i.test(extractedText)) return 'INR';
    if (/[$]|USD\b/i.test(extractedText)) return 'USD';
    if (/[€]|EUR\b/i.test(extractedText)) return 'EUR';
    if (/[£]|GBP\b/i.test(extractedText)) return 'GBP';
    return undefined;
  }
}
