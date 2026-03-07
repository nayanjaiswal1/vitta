import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { DocumentProcessingRequest } from './document-processing-request.entity';
import { DocumentProcessingResponse } from './document-processing-response.entity';

export enum DocumentReviewStatus {
  PENDING = 'pending',
  RESOLVED = 'resolved',
}

@Entity('document_processing_reviews')
@Index(['requestId'])
@Index(['responseId'])
@Index(['userId'])
export class DocumentProcessingReview {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  requestId: string;

  @ManyToOne(() => DocumentProcessingRequest, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'requestId' })
  request: DocumentProcessingRequest;

  @Column()
  responseId: string;

  @ManyToOne(() => DocumentProcessingResponse, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'responseId' })
  response: DocumentProcessingResponse;

  @Column()
  userId: string;

  @Column({
    type: 'enum',
    enum: DocumentReviewStatus,
    default: DocumentReviewStatus.PENDING,
  })
  status: DocumentReviewStatus;

  @Column({ type: 'text' })
  reason: string;

  @Column({ nullable: true })
  priority: string;

  @Column({ nullable: true })
  resolutionNotes: string;

  @Column({ nullable: true })
  resolvedByUserId: string;

  @Column({ type: 'timestamp', nullable: true })
  resolvedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
