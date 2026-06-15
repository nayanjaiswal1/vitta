import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { AIProvider, ChatMessageRole } from './enums';
import { ChatConversation } from './chat-conversation.entity';

@Entity({ name: 'chat_messages' })
@Index(['conversationId', 'createdAt'])
export class ChatMessage extends BaseEntity {
  @Column({ type: 'uuid', name: 'conversation_id' })
  conversationId!: string;

  @ManyToOne(() => ChatConversation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'conversation_id' })
  conversation!: ChatConversation;

  @Column({
    type: 'enum',
    enum: ChatMessageRole,
    enumName: 'chat_message_role',
  })
  role!: ChatMessageRole;

  @Column({ type: 'text' })
  content!: string;

  @Column({
    type: 'enum',
    enum: AIProvider,
    enumName: 'ai_provider',
    nullable: true,
  })
  provider!: AIProvider | null;

  @Column({ type: 'varchar', length: 120, nullable: true, name: 'model_used' })
  modelUsed!: string | null;

  @Column({ type: 'int', nullable: true, name: 'tokens_used' })
  tokensUsed!: number | null;

  @Column({ type: 'jsonb', nullable: true, name: 'tool_calls' })
  toolCalls!: Array<{ name: string; input: Record<string, unknown>; output?: unknown }> | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;
}
