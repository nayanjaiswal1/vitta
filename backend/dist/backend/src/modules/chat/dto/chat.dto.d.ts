export declare class SendMessageDto {
    message: string;
    conversationId?: string;
    context?: Record<string, any>;
}
export declare class CreateConversationDto {
    title?: string;
    metadata?: Record<string, any>;
}
export declare class UpdateConversationDto {
    title?: string;
    isArchived?: boolean;
    metadata?: Record<string, any>;
}
export declare class GetConversationsDto {
    limit?: number;
    offset?: number;
    includeArchived?: boolean;
}
export declare class GetMessagesDto {
    limit?: number;
    offset?: number;
}
export declare class ProcessCommandDto {
    command: string;
    params: Record<string, any>;
}
export declare class ProcessDocumentDto {
    conversationId?: string;
    accountId?: string;
    provider?: string;
}
export declare class ConfirmProcessedDocumentDto {
    requestId: string;
    responseId?: string;
    accountId: string;
    conversationId?: string;
    extractedData?: Record<string, any>;
}
