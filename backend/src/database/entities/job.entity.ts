import { Check, Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { JobKind, JobPriority, JobStatus } from './enums';

@Entity({ name: 'jobs' })
@Index(['status', 'scheduledAt'])
@Index(['userId'])
@Check(`"attempts" >= 0`)
@Check(`"max_attempts" > 0`)
export class Job extends BaseEntity {
  @Column({ type: 'uuid', nullable: true, name: 'user_id' })
  userId!: string | null;

  @Column({
    type: 'enum',
    enum: JobKind,
    enumName: 'job_kind',
  })
  kind!: JobKind;

  @Column({
    type: 'enum',
    enum: JobStatus,
    default: JobStatus.WAITING,
    enumName: 'job_status',
  })
  status!: JobStatus;

  @Column({
    type: 'enum',
    enum: JobPriority,
    default: JobPriority.NORMAL,
    enumName: 'job_priority',
  })
  priority!: JobPriority;

  @Column({ type: 'jsonb', nullable: true })
  payload!: Record<string, unknown> | null;

  @Column({ type: 'int', default: 0 })
  attempts!: number;

  @Column({ type: 'int', default: 3, name: 'max_attempts' })
  maxAttempts!: number;

  @Column({ type: 'timestamptz', nullable: true, name: 'scheduled_at' })
  scheduledAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'started_at' })
  startedAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'completed_at' })
  completedAt!: Date | null;

  @Column({ type: 'text', nullable: true, name: 'error_message' })
  errorMessage!: string | null;

  @Column({ type: 'jsonb', nullable: true })
  result!: Record<string, unknown> | null;
}
