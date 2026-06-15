import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { ImportSourceKind, ImportStatus } from './enums';
import { User } from './user.entity';

@Entity({ name: 'import_logs' })
@Index(['userId', 'createdAt'])
@Index(['status'])
export class ImportLog extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: 500, name: 'file_name' })
  fileName!: string;

  @Column({
    type: 'enum',
    enum: ImportSourceKind,
    enumName: 'import_source_kind',
    name: 'source_kind',
  })
  sourceKind!: ImportSourceKind;

  @Column({ type: 'bigint', nullable: true, name: 'file_size_bytes' })
  fileSizeBytes!: string | null;

  @Column({ type: 'varchar', length: 1024, nullable: true, name: 'file_path' })
  filePath!: string | null;

  @Column({
    type: 'enum',
    enum: ImportStatus,
    default: ImportStatus.PENDING,
    enumName: 'import_status',
  })
  status!: ImportStatus;

  @Column({ type: 'int', default: 0, name: 'total_records' })
  totalRecords!: number;

  @Column({ type: 'int', default: 0, name: 'successful_records' })
  successfulRecords!: number;

  @Column({ type: 'int', default: 0, name: 'failed_records' })
  failedRecords!: number;

  @Column({ type: 'int', default: 0, name: 'duplicate_records' })
  duplicateRecords!: number;

  @Column({ type: 'jsonb', nullable: true })
  errors!: Array<{ row?: number; code: string; message: string }> | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'started_at' })
  startedAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'completed_at' })
  completedAt!: Date | null;
}
