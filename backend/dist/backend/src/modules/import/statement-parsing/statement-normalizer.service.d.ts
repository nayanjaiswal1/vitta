import { PdfParseResult } from '../pdf-parser.service';
import { NormalizedStatementDocument } from './statement-parsing.types';
export declare class StatementNormalizerService {
    normalizePdf(filePath: string, pdfData: PdfParseResult): NormalizedStatementDocument;
    private detectFileType;
    private buildLayoutFingerprint;
    private estimateTransactionRows;
    private detectCurrency;
}
