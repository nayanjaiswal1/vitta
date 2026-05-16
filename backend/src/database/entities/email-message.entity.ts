import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  Unique,
} from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { EmailConnection } from './email-connection.entity';
import { EmailParsingStatus } from './enums';
import { User } from './user.entity';

@Entity({ name: 'email_messages' })
@Unique('uq_email_messages__connection_id_message_id', ['connectionId', 'messageId'])
@Index(['userId', 'emailDate'])
@Index(['connectionId', 'parsingStatus'])
@Index(['threadId'])
export class EmailMessage extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'uuid', name: 'connection_id' })
  connectionId!: string;

  @ManyToOne(() => EmailConnection, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'connection_id' })
  connection!: EmailConnection;

  @Column({ type: 'varchar', length: 200, name: 'message_id' })
  messageId!: string;

  @Column({ type: 'varchar', length: 200, nullable: true, name: 'thread_id' })
  threadId!: string | null;

  @Column({ type: 'varchar', length: 500, name: 'from_address' })
  fromAddress!: string;

  @Column({ type: 'varchar', length: 500, nullable: true, name: 'to_address' })
  toAddress!: string | null;

  @Column({ type: 'varchar', length: 1000 })
  subject!: string;

  @Column({ type: 'timestamptz', name: 'email_date' })
  emailDate!: Date;

  @Column({ type: 'text', nullable: true, name: 'text_content' })
  textContent!: string | null;

  @Column({ type: 'text', nullable: true, name: 'html_content' })
  htmlContent!: string | null;

  @Column({ type: 'jsonb', nullable: true })
  headers!: Record<string, string> | null;

  @Column({
    type: 'enum',
    enum: EmailParsingStatus,
    default: EmailParsingStatus.PENDING,
    enumName: 'email_parsing_status',
    name: 'parsing_status',
  })
  parsingStatus!: EmailParsingStatus;

  @Column({ type: 'timestamptz', nullable: true, name: 'parsed_at' })
  parsedAt!: Date | null;

  @Column({ type: 'int', default: 0, name: 'parse_attempts' })
  parseAttempts!: number;

  @Column({ type: 'text', nullable: true, name: 'parsing_error' })
  parsingError!: string | null;

  @Column({ type: 'text', array: true, default: () => "'{}'::text[]" })
  labels!: string[];

  @Column({ type: 'boolean', default: false, name: 'is_starred' })
  isStarred!: boolean;

  @Column({ type: 'boolean', default: false, name: 'is_archived' })
  isArchived!: boolean;

  @Column({ type: 'int', nullable: true, name: 'attachment_count' })
  attachmentCount!: number | null;

  @Column({ type: 'int', nullable: true, name: 'body_size_bytes' })
  bodySizeBytes!: number | null;

  @OneToMany(
    'EmailExtractedTransaction',
    (e: { emailMessage: EmailMessage }) => e.emailMessage,
  )
  extractedTransactions!: unknown[];
}
