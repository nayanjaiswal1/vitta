import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { Report } from './report.entity';
import { User } from './user.entity';

@Entity({ name: 'report_shares' })
@Index(['reportId'])
@Unique(['reportId', 'sharedWithUserId'])
export class ReportShare extends BaseEntity {
  @Column({ type: 'uuid', name: 'report_id' })
  reportId!: string;

  @ManyToOne(() => Report, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'report_id' })
  report!: Report;

  @Column({ type: 'uuid', name: 'shared_with_user_id' })
  sharedWithUserId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'shared_with_user_id' })
  sharedWithUser!: User;

  @Column({ type: 'boolean', default: false, name: 'can_edit' })
  canEdit!: boolean;
}
