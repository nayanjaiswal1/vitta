import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  Unique,
} from 'typeorm';
import { SoftDeletableEntity } from '../common/base.entity';
import { encryptedTransformer } from '../common/transformers';
import { EmailConnectionStatus, EmailProvider } from './enums';
import { User } from './user.entity';

export interface EmailConnectionPreferences {
  syncIntervalMinutes?: number;
  parseTransactions?: boolean;
  parseOrders?: boolean;
  filterLabels?: string[];
  filterSenders?: string[];
  notifyOnNewTransactions?: boolean;
}

@Entity({ name: 'email_connections' })
@Unique('uq_email_connections__user_id_email', ['userId', 'email'])
@Index(['userId', 'status'])
@Check(`("imap_port" IS NULL) OR ("imap_port" BETWEEN 1 AND 65535)`)
export class EmailConnection extends SoftDeletableEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'citext' })
  email!: string;

  @Column({ type: 'enum', enum: EmailProvider, enumName: 'email_provider' })
  provider!: EmailProvider;

  @Column({
    type: 'text',
    nullable: true,
    name: 'imap_password_encrypted',
    transformer: encryptedTransformer,
  })
  imapPassword!: string | null;

  @Column({
    type: 'text',
    nullable: true,
    name: 'access_token_encrypted',
    transformer: encryptedTransformer,
  })
  accessToken!: string | null;

  @Column({
    type: 'text',
    nullable: true,
    name: 'refresh_token_encrypted',
    transformer: encryptedTransformer,
  })
  refreshToken!: string | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'token_expires_at' })
  tokenExpiresAt!: Date | null;

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'imap_host' })
  imapHost!: string | null;

  @Column({ type: 'int', nullable: true, name: 'imap_port' })
  imapPort!: number | null;

  @Column({ type: 'boolean', default: true, name: 'use_tls' })
  useTls!: boolean;

  @Column({
    type: 'enum',
    enum: EmailConnectionStatus,
    default: EmailConnectionStatus.DISCONNECTED,
    enumName: 'email_connection_status',
  })
  status!: EmailConnectionStatus;

  @Column({ type: 'varchar', length: 500, nullable: true, name: 'error_message' })
  errorMessage!: string | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'last_sync_at' })
  lastSyncAt!: Date | null;

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'last_sync_history_id' })
  lastSyncHistoryId!: string | null;

  @Column({ type: 'bigint', default: 0, name: 'transactions_extracted' })
  transactionsExtracted!: string;

  @Column({ type: 'bigint', default: 0, name: 'orders_extracted' })
  ordersExtracted!: string;

  @Column({ type: 'boolean', default: true, name: 'auto_sync' })
  autoSync!: boolean;

  @Column({ type: 'jsonb', nullable: true })
  preferences!: EmailConnectionPreferences | null;
}
