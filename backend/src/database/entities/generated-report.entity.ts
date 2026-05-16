import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { GeneratedReportStatus, ReportFormat } from './enums';
import { Report } from './report.entity';
import { User } from './user.entity';

@Entity({ name: 'generated_reports' })
@Index(['userId', 'createdAt'])
@Index(['reportId'])
export class GeneratedReport extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'uuid', nullable: true, name: 'report_id' })
  reportId!: string | null;

  @ManyToOne(() => Report, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'report_id' })
  report!: Report | null;

  @Column({
    type: 'enum',
    enum: ReportFormat,
    enumName: 'report_format',
  })
  format!: ReportFormat;

  @Column({
    type: 'enum',
    enum: GeneratedReportStatus,
    default: GeneratedReportStatus.PENDING,
    enumName: 'generated_report_status',
  })
  status!: GeneratedReportStatus;

  @Column({ type: 'varchar', length: 1024, nullable: true, name: 'file_path' })
  filePath!: string | null;

  @Column({ type: 'bigint', nullable: true, name: 'file_size_bytes' })
  fileSizeBytes!: string | null;

  @Column({ type: 'text', nullable: true, name: 'error_message' })
  errorMessage!: string | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'completed_at' })
  completedAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'expires_at' })
  expiresAt!: Date | null;
}
