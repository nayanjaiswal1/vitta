import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { Transaction } from './transaction.entity';
import { User } from './user.entity';

@Entity({ name: 'transaction_attachments' })
@Index(['transactionId'])
export class TransactionAttachment extends BaseEntity {
  @Column({ type: 'uuid', name: 'transaction_id' })
  transactionId!: string;

  @ManyToOne(() => Transaction, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'transaction_id' })
  transaction!: Transaction;

  @Column({ type: 'uuid', name: 'uploaded_by_user_id' })
  uploadedByUserId!: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'uploaded_by_user_id' })
  uploadedByUser!: User;

  @Column({ type: 'varchar', length: 1024, name: 'file_url' })
  fileUrl!: string;

  @Column({ type: 'varchar', length: 255, name: 'file_name' })
  fileName!: string;

  @Column({ type: 'varchar', length: 120, name: 'mime_type' })
  mimeType!: string;

  @Column({ type: 'bigint', name: 'file_size_bytes' })
  fileSizeBytes!: string;

  @Column({ type: 'varchar', length: 64, nullable: true, name: 'sha256' })
  sha256!: string | null;
}
