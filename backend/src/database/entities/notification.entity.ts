import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';

export enum NotificationType {
  BUDGET_ALERT = 'budget_alert',
  GROUP_SETTLEMENT = 'group_settlement',
  DUE_REPAYMENT = 'due_repayment',
  AI_INSIGHT = 'ai_insight',
  IMPORT_COMPLETE = 'import_complete',
  REMINDER = 'reminder',
  SYSTEM = 'system',
  PAYMENT = 'payment',
  SUBSCRIPTION = 'subscription',
  EMAIL_SYNC = 'email_sync',
  // Household management
  ALLOWANCE_CREATED = 'ALLOWANCE_CREATED',
  ALLOWANCE_UPDATED = 'ALLOWANCE_UPDATED',
  ALLOWANCE_DELETED = 'ALLOWANCE_DELETED',
  ALLOWANCE_PAID = 'ALLOWANCE_PAID',
  ALLOWANCE_PAYMENT_FAILED = 'ALLOWANCE_PAYMENT_FAILED',
  SPENDING_LIMIT_WARNING = 'SPENDING_LIMIT_WARNING',
  SPENDING_LIMIT_EXCEEDED = 'SPENDING_LIMIT_EXCEEDED',
  ROLE_CHANGED = 'ROLE_CHANGED',
  REMOVED_FROM_HOUSEHOLD = 'REMOVED_FROM_HOUSEHOLD',
  INVITATION_ACCEPTED = 'INVITATION_ACCEPTED',
  ACCOUNT_SUSPENDED = 'ACCOUNT_SUSPENDED',
  ACCOUNT_RESTORED = 'ACCOUNT_RESTORED',
}

export enum NotificationStatus {
  UNREAD = 'unread',
  READ = 'read',
  DISMISSED = 'dismissed',
}

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ type: 'text' })
  message: string;

  @Column({ type: 'enum', enum: NotificationType })
  type: NotificationType;

  @Column({ type: 'enum', enum: NotificationStatus, default: NotificationStatus.UNREAD })
  status: NotificationStatus;

  @Column({ type: 'jsonb', nullable: true })
  data: Record<string, unknown>;

  @Column({ nullable: true })
  link: string;

  @Column()
  userId: string;

  @ManyToOne(() => User, (user) => user.notifications, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ nullable: true })
  readAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
