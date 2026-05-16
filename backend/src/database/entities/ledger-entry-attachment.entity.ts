import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { LedgerEntry } from './ledger-entry.entity';
import { User } from './user.entity';

@Entity({ name: 'ledger_entry_attachments' })
@Index(['entryId'])
export class LedgerEntryAttachment extends BaseEntity {
  @Column({ type: 'uuid', name: 'entry_id' })
  entryId!: string;

  @ManyToOne(() => LedgerEntry, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entry_id' })
  entry!: LedgerEntry;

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
}
