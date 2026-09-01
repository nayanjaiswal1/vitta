import { ParsedTransaction } from '../bank-statement-regex-parser.service';
export type StatementFileType = 'pdf' | 'scanned-pdf' | 'csv' | 'xlsx' | 'image' | 'unknown';
export type StatementPipelineMode = 'auto' | 'deterministic-only' | 'ai-only';
export type StatementAiProviderName = 'openai' | 'anthropic' | 'local' | 'gemini';
export interface NormalizedStatementDocument {
    filePath?: string;
    fileType: StatementFileType;
    extractedText: string;
    tables?: Array<{
        data?: Array<{
            cells: string[];
        }>;
    }>;
    pageCount?: number;
    metadata?: Record<string, unknown>;
    layoutFingerprint: string;
    expectedTransactionRows: number;
    hasEmbeddedText: boolean;
    ocrConfidence?: number;
    detectedCurrency?: string;
}
export interface StatementParserPluginResult {
    parserId: string;
    parserVersion: string;
    transactions: ParsedTransaction[];
    openingBalance?: number;
    closingBalance?: number;
    accountNumber?: string;
    bankName?: string;
    statementPeriod?: {
        from: string;
        to: string;
    };
    confidence: number;
    coverage: number;
    parserNotes?: string[];
}
export interface StatementValidationIssue {
    code: 'missing_columns' | 'layout_shift' | 'ocr_noise' | 'duplicate_transactions' | 'currency_inconsistency' | 'balance_mismatch';
    severity: 'warning' | 'error';
    message: string;
}
export interface StatementValidationResult {
    issues: StatementValidationIssue[];
    adjustedConfidence: number;
    shouldEscalateToAi: boolean;
}
export interface StatementAiExtractionResult extends StatementParserPluginResult {
    provider: StatementAiProviderName;
    tokensUsed?: number;
    cost?: number;
    cacheHit?: boolean;
}
export interface StatementPipelineResult extends StatementParserPluginResult {
    method: 'regex' | 'ai' | 'hybrid';
    aiProvider?: StatementAiProviderName;
    tokensUsed?: number;
    cost?: number;
    fallbackUsed: boolean;
    comparisonData?: {
        deterministicConfidence?: number;
        aiConfidence?: number;
        methodChosen: string;
        reason: string;
    };
    validationIssues: StatementValidationIssue[];
}
