import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { SoftDeletableEntity } from '../common/base.entity';
import { LedgerEntry } from './ledger-entry.entity';
import { LedgerGroup } from './ledger-group.entity';
import { User } from './user.entity';

@Entity({ name: 'ledger_comments' })
@Index(['groupId', 'createdAt'])
@Index(['entryId'])
export class LedgerComment extends SoftDeletableEntity {
  @Column({ type: 'uuid', name: 'group_id' })
  groupId!: string;

  @ManyToOne(() => LedgerGroup, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'group_id' })
  group!: LedgerGroup;

  @Column({ type: 'uuid', nullable: true, name: 'entry_id' })
  entryId!: string | null;

  @ManyToOne(() => LedgerEntry, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'entry_id' })
  entry!: LedgerEntry | null;

  @Column({ type: 'uuid', name: 'author_user_id' })
  authorUserId!: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'author_user_id' })
  authorUser!: User;

  @Column({ type: 'uuid', nullable: true, name: 'parent_comment_id' })
  parentCommentId!: string | null;

  @ManyToOne(() => LedgerComment, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'parent_comment_id' })
  parentComment!: LedgerComment | null;

  @Column({ type: 'text' })
  content!: string;

  @Column({ type: 'boolean', default: false, name: 'is_edited' })
  isEdited!: boolean;
}
