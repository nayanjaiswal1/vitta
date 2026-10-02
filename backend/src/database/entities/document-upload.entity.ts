import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { User } from './user.entity';

export type DocumentUploadStatus = 'done' | 'needs_password' | 'failed';

/**
 * One file read by "AI sync & edit → Upload files": what it was, and the statements/invoices
 * extracted from it (the statement-sync JSON shape). Unique per user + file hash, so the same
 * file uploaded again reuses its extraction instead of another AI call.
 */
@Entity({ name: 'document_uploads' })
@Index(['userId', 'fileHash'], { unique: true })
@Index(['userId', 'createdAt'])
export class DocumentUpload extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: 255, name: 'file_name' })
  fileName!: string;

  @Column({ type: 'varchar', length: 64, name: 'file_hash' })
  fileHash!: string;

  @Column({ type: 'varchar', length: 120, name: 'mime_type' })
  mimeType!: string;

  @Column({ type: 'int', name: 'size_bytes' })
  sizeBytes!: number;

  @Column({ type: 'varchar', length: 20 })
  status!: DocumentUploadStatus;

  @Column({ type: 'text', nullable: true })
  error!: string | null;

  /** `{account, transactions}[]` as accepted by the statement-sync JSON parser. */
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  statements!: Record<string, unknown>[];
}
