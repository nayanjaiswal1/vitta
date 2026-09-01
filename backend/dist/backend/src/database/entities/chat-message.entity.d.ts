import { BaseEntity } from '../common/base.entity';
import { AIProvider, ChatMessageRole } from './enums';
import { ChatConversation } from './chat-conversation.entity';
export declare class ChatMessage extends BaseEntity {
    conversationId: string;
    conversation: ChatConversation;
    role: ChatMessageRole;
    content: string;
    provider: AIProvider | null;
    modelUsed: string | null;
    tokensUsed: number | null;
    toolCalls: Array<{
        name: string;
        input: Record<string, unknown>;
        output?: unknown;
    }> | null;
    metadata: Record<string, unknown> | null;
}
