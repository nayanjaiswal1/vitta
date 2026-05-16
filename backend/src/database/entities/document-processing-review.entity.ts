import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { DocumentProcessingRequest } from './document-processing-request.entity';
import { DocumentProcessingResponse } from './document-processing-response.entity';
import { DocumentReviewStatus } from './enums';
import { User } from './user.entity';

@Entity({ name: 'document_processing_reviews' })
@Index(['requestId'])
@Index(['responseId'])
@Index(['userId', 'status'])
export class DocumentProcessingReview extends BaseEntity {
  @Column({ type: 'uuid', name: 'request_id' })
  requestId!: string;

  @ManyToOne(() => DocumentProcessingRequest, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'request_id' })
  request!: DocumentProcessingRequest;

  @Column({ type: 'uuid', name: 'response_id' })
  responseId!: string;

  @ManyToOne(() => DocumentProcessingResponse, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'response_id' })
  response!: DocumentProcessingResponse;

  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({
    type: 'enum',
    enum: DocumentReviewStatus,
    default: DocumentReviewStatus.PENDING,
    enumName: 'document_review_status',
  })
  status!: DocumentReviewStatus;

  @Column({ type: 'text' })
  reason!: string;

  @Column({ type: 'varchar', length: 32, nullable: true })
  priority!: string | null;

  @Column({ type: 'text', nullable: true, name: 'resolution_notes' })
  resolutionNotes!: string | null;

  @Column({ type: 'uuid', nullable: true, name: 'resolved_by_user_id' })
  resolvedByUserId!: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'resolved_by_user_id' })
  resolvedByUser!: User | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'resolved_at' })
  resolvedAt!: Date | null;
}
