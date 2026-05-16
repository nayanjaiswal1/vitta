import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { SoftDeletableEntity } from '../common/base.entity';
import { ReportFormat, ReportKind } from './enums';
import { User } from './user.entity';

@Entity({ name: 'reports' })
@Index(['userId', 'createdAt'])
export class Report extends SoftDeletableEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({
    type: 'enum',
    enum: ReportKind,
    enumName: 'report_kind',
  })
  kind!: ReportKind;

  @Column({
    type: 'enum',
    enum: ReportFormat,
    enumName: 'report_format',
  })
  format!: ReportFormat;

  @Column({ type: 'jsonb', nullable: true })
  config!: Record<string, unknown> | null;

  @Column({ type: 'boolean', default: false, name: 'is_scheduled' })
  isScheduled!: boolean;

  @Column({ type: 'uuid', nullable: true, name: 'recurrence_rule_id' })
  recurrenceRuleId!: string | null;
}
