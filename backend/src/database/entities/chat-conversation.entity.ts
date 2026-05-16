import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { SoftDeletableEntity } from '../common/base.entity';
import { User } from './user.entity';

@Entity({ name: 'chat_conversations' })
@Index(['userId', 'createdAt'])
export class ChatConversation extends SoftDeletableEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: 255, nullable: true })
  title!: string | null;

  @Column({ type: 'jsonb', nullable: true, name: 'context_snapshot' })
  contextSnapshot!: Record<string, unknown> | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'last_message_at' })
  lastMessageAt!: Date | null;

  @Column({ type: 'boolean', default: false, name: 'is_archived' })
  isArchived!: boolean;
}
