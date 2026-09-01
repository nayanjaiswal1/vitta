import { ParsedTransaction } from '../bank-statement-regex-parser.service';
export declare class StatementDeduplicationService {
    deduplicate(transactions: ParsedTransaction[]): {
        transactions: ParsedTransaction[];
        duplicatesRemoved: number;
    };
    private createSignature;
}
