import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { RecurrencePeriod, RecurrenceStatus } from './enums';
import { User } from './user.entity';

@Entity({ name: 'recurrence_rules' })
@Index(['userId', 'status', 'nextRunAt'])
@Check(
  `"interval" >= 1 AND ("max_occurrences" IS NULL OR "max_occurrences" >= 1) AND ("occurrences_completed" >= 0)`,
)
export class RecurrenceRule extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'enum', enum: RecurrencePeriod, enumName: 'recurrence_period' })
  period!: RecurrencePeriod;

  @Column({ type: 'smallint', default: 1 })
  interval!: number;

  @Column({ type: 'smallint', array: true, nullable: true, name: 'days_of_week' })
  daysOfWeek!: number[] | null;

  @Column({ type: 'smallint', nullable: true, name: 'day_of_month' })
  dayOfMonth!: number | null;

  @Column({ type: 'date', name: 'start_date' })
  startDate!: Date;

  @Column({ type: 'date', nullable: true, name: 'end_date' })
  endDate!: Date | null;

  @Column({ type: 'int', nullable: true, name: 'max_occurrences' })
  maxOccurrences!: number | null;

  @Column({ type: 'int', default: 0, name: 'occurrences_completed' })
  occurrencesCompleted!: number;

  @Column({ type: 'timestamptz', nullable: true, name: 'last_run_at' })
  lastRunAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'next_run_at' })
  nextRunAt!: Date | null;

  @Column({
    type: 'enum',
    enum: RecurrenceStatus,
    default: RecurrenceStatus.ACTIVE,
    enumName: 'recurrence_status',
  })
  status!: RecurrenceStatus;

  @Column({ type: 'jsonb' })
  template!: Record<string, unknown>;

  @Column({ type: 'varchar', length: 32, name: 'template_kind' })
  templateKind!: string;
}
