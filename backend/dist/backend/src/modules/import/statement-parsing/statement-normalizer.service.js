"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatementNormalizerService = void 0;
const common_1 = require("@nestjs/common");
let StatementNormalizerService = class StatementNormalizerService {
    normalizePdf(filePath, pdfData) {
        const extractedText = pdfData.text || '';
        return {
            filePath,
            fileType: this.detectFileType(filePath, extractedText),
            extractedText,
            tables: pdfData.tables,
            pageCount: pdfData.numPages,
            metadata: pdfData.metadata || undefined,
            layoutFingerprint: this.buildLayoutFingerprint(extractedText, pdfData.tables),
            expectedTransactionRows: this.estimateTransactionRows(extractedText, pdfData.tables),
            hasEmbeddedText: extractedText.trim().length > 0,
            ocrConfidence: pdfData.confidence,
            detectedCurrency: this.detectCurrency(extractedText),
        };
    }
    detectFileType(filePath, extractedText) {
        const normalizedPath = filePath.toLowerCase();
        if (normalizedPath.endsWith('.csv')) {
            return 'csv';
        }
        if (normalizedPath.endsWith('.xlsx') || normalizedPath.endsWith('.xls')) {
            return 'xlsx';
        }
        if (normalizedPath.endsWith('.png') ||
            normalizedPath.endsWith('.jpg') ||
            normalizedPath.endsWith('.jpeg') ||
            normalizedPath.endsWith('.webp')) {
            return 'image';
        }
        if (normalizedPath.endsWith('.pdf')) {
            return extractedText.trim().length > 0 ? 'pdf' : 'scanned-pdf';
        }
        return 'unknown';
    }
    buildLayoutFingerprint(extractedText, tables) {
        const firstLines = extractedText
            .split(/\r?\n/)
            .map((line) => line.trim().toLowerCase())
            .filter(Boolean)
            .slice(0, 8)
            .join('|');
        return `${tables?.length || 0}:${firstLines.slice(0, 240)}`;
    }
    estimateTransactionRows(extractedText, tables) {
        const tableRows = (tables || []).reduce((count, table) => {
            const rows = table?.data?.length || 0;
            return count + Math.max(0, rows - 1);
        }, 0);
        if (tableRows > 0) {
            return tableRows;
        }
        const lineMatches = extractedText.match(/\b\d{1,2}[\/\-]\d{1,2}[\/\-](?:\d{2}|\d{4})\b/g);
        return lineMatches?.length || 0;
    }
    detectCurrency(extractedText) {
        if (/[₹]|INR\b/i.test(extractedText))
            return 'INR';
        if (/[$]|USD\b/i.test(extractedText))
            return 'USD';
        if (/[€]|EUR\b/i.test(extractedText))
            return 'EUR';
        if (/[£]|GBP\b/i.test(extractedText))
            return 'GBP';
        return undefined;
    }
};
exports.StatementNormalizerService = StatementNormalizerService;
exports.StatementNormalizerService = StatementNormalizerService = __decorate([
    (0, common_1.Injectable)()
], StatementNormalizerService);
//# sourceMappingURL=statement-normalizer.service.js.map