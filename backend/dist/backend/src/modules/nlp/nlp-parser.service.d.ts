import { ParsedMessageDto } from './dto/parsed-message.dto';
export declare class NlpParserService {
    private readonly logger;
    private readonly patterns;
    parseMessage(message: string, userId: string): Promise<ParsedMessageDto>;
    private extractMentions;
    private extractHashtags;
    private extractAmount;
    private extractSplitMethod;
    private extractDate;
    private extractAccountReference;
    private detectTransactionType;
    private classifyIntent;
    private extractDescription;
    private calculateConfidence;
}
