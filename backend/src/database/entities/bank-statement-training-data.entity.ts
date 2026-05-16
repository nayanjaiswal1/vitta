import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { encryptedTransformer } from '../common/transformers';
import { DocumentProcessingRequest } from './document-processing-request.entity';
import { User } from './user.entity';

@Entity({ name: 'bank_statement_training_data' })
@Index(['userId', 'createdAt'])
@Index(['documentRequestId'])
@Check(`"ai_confidence" IS NULL OR ("ai_confidence" BETWEEN 0 AND 1)`)
@Check(`"overall_confidence" BETWEEN 0 AND 1`)
@Check(`"extraction_accuracy" IS NULL OR ("extraction_accuracy" BETWEEN 0 AND 1)`)
@Check(`"training_weight" >= 0`)
@Check(`"processing_cost" >= 0`)
export class BankStatementTrainingData extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'uuid', nullable: true, name: 'document_request_id' })
  documentRequestId!: string | null;

  @ManyToOne(() => DocumentProcessingRequest, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'document_request_id' })
  documentRequest!: DocumentProcessingRequest | null;

  @Column({
    type: 'text',
    name: 'raw_pdf_text_encrypted',
    transformer: encryptedTransformer,
  })
  rawPdfText!: string;

  @Column({ type: 'jsonb', nullable: true, name: 'extracted_tables' })
  extractedTables!: Record<string, unknown> | null;

  @Column({ type: 'jsonb', nullable: true, name: 'pdf_metadata' })
  pdfMetadata!: Record<string, unknown> | null;

  @Column({ type: 'varchar', length: 40, nullable: true, name: 'extraction_method' })
  extractionMethod!: string | null;

  @Column({
    type: 'text',
    nullable: true,
    name: 'ai_extracted_data_encrypted',
    transformer: encryptedTransformer,
  })
  aiExtractedData!: string | null;

  @Column({ type: 'numeric', precision: 5, scale: 4, nullable: true, name: 'ai_confidence' })
  aiConfidence!: string | null;

  @Column({
    type: 'text',
    nullable: true,
    name: 'user_corrected_data_encrypted',
    transformer: encryptedTransformer,
  })
  userCorrectedData!: string | null;

  @Column({
    type: 'text',
    array: true,
    default: () => "'{}'::text[]",
    name: 'corrected_fields',
  })
  correctedFields!: string[];

  @Column({ type: 'boolean', default: false, name: 'was_edited' })
  wasEdited!: boolean;

  @Column({ type: 'timestamptz', nullable: true, name: 'edited_at' })
  editedAt!: Date | null;

  @Column({ type: 'varchar', length: 120, nullable: true, name: 'bank_name' })
  bankName!: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true, name: 'statement_format' })
  statementFormat!: string | null;

  @Column({ type: 'date', nullable: true, name: 'statement_start_date' })
  statementStartDate!: Date | null;

  @Column({ type: 'date', nullable: true, name: 'statement_end_date' })
  statementEndDate!: Date | null;

  @Column({
    type: 'text',
    nullable: true,
    name: 'account_number_encrypted',
    transformer: encryptedTransformer,
  })
  accountNumber!: string | null;

  @Column({
    type: 'text',
    nullable: true,
    name: 'extended_metadata_encrypted',
    transformer: encryptedTransformer,
    comment: 'Encrypted JSON containing PII (account holder name, address, tax ID, etc.)',
  })
  extendedMetadata!: string | null;

  @Column({ type: 'numeric', precision: 5, scale: 4, default: 0, name: 'overall_confidence' })
  overallConfidence!: string;

  @Column({ type: 'boolean', default: false, name: 'is_valid_for_training' })
  isValidForTraining!: boolean;

  @Column({ type: 'numeric', precision: 5, scale: 2, default: 1, name: 'training_weight' })
  trainingWeight!: string;

  @Column({ type: 'varchar', length: 20, nullable: true, name: 'quality_level' })
  qualityLevel!: string | null;

  @Column({ type: 'int', nullable: true, name: 'processing_time_ms' })
  processingTimeMs!: number | null;

  @Column({ type: 'int', nullable: true, name: 'tokens_used' })
  tokensUsed!: number | null;

  @MoneyColumn({ default: 0, comment: 'Processing cost in USD-equivalent' })
  processingCost!: number;

  @Column({ type: 'boolean', default: true, name: 'user_consented_to_training' })
  userConsentedToTraining!: boolean;

  @Column({ type: 'boolean', default: false, name: 'data_anonymized' })
  dataAnonymized!: boolean;

  @Column({ type: 'int', nullable: true, name: 'transaction_count' })
  transactionCount!: number | null;

  @Column({ type: 'int', nullable: true, name: 'correct_transaction_count' })
  correctTransactionCount!: number | null;

  @Column({
    type: 'numeric',
    precision: 5,
    scale: 4,
    nullable: true,
    name: 'extraction_accuracy',
  })
  extractionAccuracy!: string | null;

  @Column({ type: 'jsonb', nullable: true, name: 'extraction_errors' })
  extractionErrors!: Array<{ code: string; message: string }> | null;

  @Column({ type: 'text', nullable: true, name: 'parser_notes' })
  parserNotes!: string | null;
}
