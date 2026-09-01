import { MessageIntent, ParsedMessageDto, TransactionType } from './dto/parsed-message.dto';
export declare class IntentClassifierService {
    private readonly logger;
    private readonly intentPatterns;
    classify(message: string, parsedData?: Partial<ParsedMessageDto>): {
        intent: MessageIntent;
        confidence: number;
    };
    detectTransactionSubtype(message: string, intent: MessageIntent): {
        type: TransactionType | null;
        confidence: number;
    };
    suggestNextActions(intent: MessageIntent, parsedData?: Partial<ParsedMessageDto>): string[];
}
