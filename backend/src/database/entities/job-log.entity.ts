import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { JobLogLevel } from './enums';
import { Job } from './job.entity';

@Entity({ name: 'job_logs' })
@Index(['jobId', 'createdAt'])
export class JobLog extends BaseEntity {
  @Column({ type: 'uuid', name: 'job_id' })
  jobId!: string;

  @ManyToOne(() => Job, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'job_id' })
  job!: Job;

  @Column({
    type: 'enum',
    enum: JobLogLevel,
    enumName: 'job_log_level',
  })
  level!: JobLogLevel;

  @Column({ type: 'text' })
  message!: string;

  @Column({ type: 'jsonb', nullable: true })
  data!: Record<string, unknown> | null;
}
