import { BankStatementParseResult } from './bank-statement-regex-parser.service';
import { PdfParserService, PdfParseResult } from './pdf-parser.service';
import { PasswordHandlerService } from './password-handler.service';
import { User } from '@/database/entities/user.entity';
import { StatementProcessingMethod } from '../document-processing/dto/process-statement-with-password.dto';
import { DocumentProcessingProvider } from '@database/entities';
import { StatementNormalizerService } from './statement-parsing/statement-normalizer.service';
import { StatementParsingPipelineService } from './statement-parsing/statement-parsing-pipeline.service';
export interface BankStatementParseOptions {
    userId: string;
    user: User;
    filePath: string;
    password?: string;
    passwords?: string[];
    accountName?: string;
    processingMethod?: StatementProcessingMethod;
    aiProvider?: DocumentProcessingProvider.OPENAI | DocumentProcessingProvider.GEMINI;
    storeTrainingData?: boolean;
    useAutoGeneration?: boolean;
}
export interface BankStatementFullResult extends BankStatementParseResult {
    pdfData: PdfParseResult;
    processingTimeMs: number;
    tokensUsed?: number;
    cost?: number;
    fallbackUsed?: boolean;
    comparisonData?: {
        deterministicConfidence?: number;
        aiConfidence?: number;
        methodChosen: string;
        reason: string;
    };
    validationIssues?: Array<{
        code: string;
        severity: string;
        message: string;
    }>;
    [key: string]: unknown;
}
export declare class BankStatementParserService {
    private readonly pdfParserService;
    private readonly passwordHandlerService;
    private readonly statementNormalizer;
    private readonly statementParsingPipeline;
    private readonly logger;
    constructor(pdfParserService: PdfParserService, passwordHandlerService: PasswordHandlerService, statementNormalizer: StatementNormalizerService, statementParsingPipeline: StatementParsingPipelineService);
    parseStatement(options: BankStatementParseOptions): Promise<BankStatementFullResult>;
    private extractPdfWithPassword;
    private mapProcessingMethod;
}
