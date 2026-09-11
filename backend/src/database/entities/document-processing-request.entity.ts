import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { SoftDeletableEntity } from '../common/base.entity';
import { Account } from './account.entity';
import { DocumentProcessingResponse } from './document-processing-response.entity';
import { DocumentProcessingProvider, DocumentProcessingStatus } from './enums';
import { User } from './user.entity';

@Entity({ name: 'document_processing_requests' })
@Index(['userId', 'createdAt'])
@Index(['provider', 'status'])
@Index(['userId', 'fileHash'])
@Index('ix_document_processing_requests__active', ['userId', 'createdAt'], {
  where: '"deleted_at" IS NULL',
})
export class DocumentProcessingRequest extends SoftDeletableEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: 500, name: 'file_name' })
  fileName!: string;

  @Column({ type: 'varchar', length: 500, name: 'original_file_name' })
  originalFileName!: string;

  @Column({ type: 'varchar', length: 1024, name: 'file_path' })
  filePath!: string;

  @Column({ type: 'bigint', name: 'file_size_bytes' })
  fileSizeBytes!: string;

  @Column({ type: 'varchar', length: 120, name: 'mime_type' })
  mimeType!: string;

  @Column({ type: 'varchar', length: 64, nullable: true, name: 'file_hash' })
  fileHash!: string | null;

  @Column({
    type: 'enum',
    enum: DocumentProcessingProvider,
    enumName: 'document_processing_provider',
  })
  provider!: DocumentProcessingProvider;

  @Column({
    type: 'enum',
    enum: DocumentProcessingStatus,
    default: DocumentProcessingStatus.PENDING,
    enumName: 'document_processing_status',
  })
  status!: DocumentProcessingStatus;

  @Column({ type: 'uuid', nullable: true, name: 'account_id' })
  accountId!: string | null;

  @ManyToOne(() => Account, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'account_id' })
  account!: Account | null;

  @Column({ type: 'jsonb', nullable: true, name: 'request_payload' })
  requestPayload!: Record<string, unknown> | null;

  @Column({ type: 'uuid', nullable: true, name: 'original_request_id' })
  originalRequestId!: string | null;

  @ManyToOne(() => DocumentProcessingRequest, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'original_request_id' })
  originalRequest!: DocumentProcessingRequest | null;

  @OneToMany(() => DocumentProcessingRequest, (r) => r.originalRequest)
  retryAttempts!: DocumentProcessingRequest[];

  @OneToMany(() => DocumentProcessingResponse, (response) => response.request)
  responses!: DocumentProcessingResponse[];

  @Column({ type: 'smallint', default: 0, name: 'retry_count' })
  retryCount!: number;

  @Column({
    type: 'text',
    array: true,
    default: () => "'{}'::text[]",
    name: 'provider_history',
  })
  providerHistory!: string[];

  @Column({ type: 'text', nullable: true, name: 'error_message' })
  errorMessage!: string | null;
}
