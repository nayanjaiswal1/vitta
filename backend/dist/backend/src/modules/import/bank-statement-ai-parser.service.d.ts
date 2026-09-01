import { GeminiService } from '../ai/gemini.service';
import { BankStatementParseResult } from './bank-statement-regex-parser.service';
export interface AIParseOptions {
    filePath?: string;
    pdfText?: string;
    includeConfidence?: boolean;
}
export declare class BankStatementAiParserService {
    private readonly geminiService;
    private readonly logger;
    constructor(geminiService: GeminiService);
    isAvailable(): boolean;
    parseStatement(options: AIParseOptions): Promise<BankStatementParseResult>;
    private parsePdfFile;
    private parseExtractedText;
    private callGeminiWithSchema;
    private callGeminiWithText;
    private buildExtractionPrompt;
    private getBankStatementSchema;
    private normalizeAIResponse;
    validateAndEnhance(result: Partial<BankStatementParseResult>): BankStatementParseResult;
    private calculateBalance;
    compareWithRegexResults(aiResult: BankStatementParseResult, regexResult: BankStatementParseResult): {
        matchRate: number;
        differences: string[];
    };
}
