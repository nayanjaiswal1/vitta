import { StatementTable } from './pdf-table-extractor.util';
export interface PdfParseResult {
    text: string;
    numPages: number;
    metadata: any;
    isPasswordProtected: boolean;
    passwordUsed?: string;
    tables?: StatementTable[];
    confidence: number;
}
export declare class PdfParserService {
    private readonly logger;
    parsePdf(filePath: string): Promise<PdfParseResult>;
    parsePdfWithPassword(filePath: string, password: string): Promise<PdfParseResult>;
    private isPasswordError;
    private extractContent;
}
