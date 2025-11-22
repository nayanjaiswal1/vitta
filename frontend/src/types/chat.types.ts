export interface ChatConversation {
    id: string;
    title: string;
    createdAt: string;
    updatedAt: string;
    lastMessageAt: string;
    isArchived: boolean;
    metadata?: Record<string, any>;
}

export interface ChatMessage {
    id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    intent?: string;
    confidence?: number;
    parsedData?: {
        amount?: number;
        description?: string;
        mentions?: string[];
        hashtags?: string[];
        linkedEntities?: Record<string, any>;
    };
    actionResult?: Record<string, any>;
    metadata?: Record<string, any>;
    createdAt: string;
}

export interface ConversationsResponse {
    data: ChatConversation[];
    total: number;
    limit: number;
    offset: number;
}

export interface MessagesResponse {
    data: ChatMessage[];
    total: number;
    limit: number;
    offset: number;
}

export interface SendMessageResponse {
    conversationId: string;
    message: string;
    intent: string;
    parsedData: {
        amount?: number;
        description?: string;
        mentions?: string[];
        hashtags?: string[];
        linkedEntities?: Record<string, any>;
    };
    action: string;
    actionResult?: any;
    suggestions?: Array<{ text: string; command: string }>;
    confidence: number;
    timestamp: string;
}
