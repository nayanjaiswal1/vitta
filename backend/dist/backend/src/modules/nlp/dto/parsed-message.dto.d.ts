export declare enum MessageIntent {
    CREATE_TRANSACTION = "create_transaction",
    QUERY = "query",
    ANALYSIS = "analysis",
    GROUP_OPERATION = "group_operation",
    SETTINGS = "settings",
    HELP = "help",
    UNKNOWN = "unknown"
}
export declare enum TransactionType {
    EXPENSE = "expense",
    INCOME = "income",
    TRANSFER = "transfer",
    GROUP_EXPENSE = "group_expense"
}
export declare enum SplitMethod {
    EQUAL = "equal",
    CUSTOM = "custom",
    PERCENTAGE = "percentage",
    SHARES = "shares",
    FULL = "full"
}
export declare class ExtractedEntity {
    type: 'mention' | 'hashtag' | 'amount' | 'date' | 'account' | 'split';
    raw: string;
    value: any;
    position?: {
        start: number;
        end: number;
    };
    confidence?: number;
}
export declare class ParsedMessageDto {
    originalMessage: string;
    intent: MessageIntent;
    transactionType?: TransactionType;
    amount?: number;
    currency?: string;
    description?: string;
    mentions?: string[];
    hashtags?: string[];
    splitMethod?: SplitMethod;
    date?: Date;
    dateExpression?: string;
    accountReference?: string;
    entities?: ExtractedEntity[];
    confidence?: number;
    metadata?: Record<string, any>;
}
export declare class LinkedEntityDto {
    type: 'user' | 'group' | 'contact' | 'tag' | 'category' | 'account';
    id: string;
    name: string;
    originalReference: string;
    confidence: number;
}
export declare class EnrichedMessageDto extends ParsedMessageDto {
    linkedEntities?: LinkedEntityDto[];
    accountId?: string;
    categoryId?: string;
    tagIds?: string[];
    groupId?: string;
    participantIds?: string[];
    context?: Record<string, any>;
}
