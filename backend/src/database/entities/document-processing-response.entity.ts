import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { numericTransformer } from '../common/transformers';
import { DocumentProcessingProvider } from './enums';
import { DocumentProcessingRequest } from './document-processing-request.entity';
import { User } from './user.entity';

@Entity({ name: 'document_processing_responses' })
@Index(['requestId'])
@Index(['provider', 'createdAt'])
@Check(`"confidence" IS NULL OR ("confidence" BETWEEN 0 AND 1)`)
@Check(`"processing_cost" >= 0`)
export class DocumentProcessingResponse extends BaseEntity {
  @Column({ type: 'uuid', name: 'request_id' })
  requestId!: string;

  @ManyToOne(() => DocumentProcessingRequest, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'request_id' })
  request!: DocumentProcessingRequest;

  @Column({
    type: 'enum',
    enum: DocumentProcessingProvider,
    enumName: 'document_processing_provider',
  })
  provider!: DocumentProcessingProvider;

  @Column({ type: 'jsonb', name: 'response_payload' })
  responsePayload!: Record<string, unknown>;

  @Column({ type: 'jsonb', name: 'extracted_data' })
  extractedData!: Record<string, unknown>;

  @Column({ type: 'jsonb', nullable: true, name: 'document_summary' })
  documentSummary!: Record<string, unknown> | null;

  @Column({ type: 'jsonb', nullable: true, name: 'field_provenance' })
  fieldProvenance!: Record<string, unknown> | null;

  @Column({ type: 'jsonb', nullable: true, name: 'user_edited_data' })
  userEditedData!: Record<string, unknown> | null;

  @Column({ type: 'boolean', default: false, name: 'was_edited' })
  wasEdited!: boolean;

  @Column({
    type: 'text',
    array: true,
    default: () => "'{}'::text[]",
    name: 'edited_fields',
  })
  editedFields!: string[];

  @Column({ type: 'timestamptz', nullable: true, name: 'edited_at' })
  editedAt!: Date | null;

  @Column({ type: 'uuid', nullable: true, name: 'edited_by_user_id' })
  editedByUserId!: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'edited_by_user_id' })
  editedByUser!: User | null;

  @Column({
    type: 'numeric',
    precision: 5,
    scale: 4,
    nullable: true,
    transformer: numericTransformer,
  })
  confidence!: number | null;

  @Column({ type: 'int', nullable: true, name: 'processing_time_ms' })
  processingTimeMs!: number | null;

  @Column({ type: 'int', nullable: true, name: 'tokens_used' })
  tokensUsed!: number | null;

  @MoneyColumn({ default: 0, comment: 'AI processing cost in USD-equivalent' })
  processingCost!: number;

  @Column({ type: 'boolean', default: false, name: 'review_required' })
  reviewRequired!: boolean;

  @Column({ type: 'text', nullable: true, name: 'error_message' })
  errorMessage!: string | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'completed_at' })
  completedAt!: Date | null;
}
