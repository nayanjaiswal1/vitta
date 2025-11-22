import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    CreateDateColumn,
    JoinColumn,
    Index,
} from 'typeorm';
import { ChatConversation } from './chat-conversation.entity';

export enum ChatMessageRole {
    USER = 'user',
    ASSISTANT = 'assistant',
    SYSTEM = 'system',
}

@Entity('chat_messages')
@Index(['conversationId', 'createdAt'])
export class ChatMessage {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'conversation_id' })
    conversationId: string;

    @ManyToOne(() => ChatConversation, (conversation) => conversation.messages, {
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'conversation_id' })
    conversation: ChatConversation;

    @Column({
        type: 'enum',
        enum: ChatMessageRole,
        default: ChatMessageRole.USER,
    })
    role: ChatMessageRole;

    @Column({ type: 'text' })
    content: string;

    @Column({ nullable: true })
    intent: string;

    @Column({ type: 'float', nullable: true })
    confidence: number;

    @Column({ name: 'parsed_data', type: 'jsonb', nullable: true })
    parsedData: Record<string, any>;

    @Column({ name: 'action_result', type: 'jsonb', nullable: true })
    actionResult: Record<string, any>;

    @Column({ type: 'jsonb', nullable: true })
    metadata: Record<string, any>;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;
}
