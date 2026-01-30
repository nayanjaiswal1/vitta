import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';

@Entity('user_settings')
export class UserSettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  userId: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  // Gmail Integration Settings
  @Column({ default: false })
  gmailIntegrationEnabled: boolean;

  @Column({ type: 'date', nullable: true })
  emailStartDate: Date; // null = current month start

  @Column({ type: 'date', nullable: true })
  emailEndDate: Date; // null = current month end

  @Column({ type: 'simple-array', nullable: true })
  trackedSenderEmails: string[]; // empty = all known banks/merchants

  @Column({ default: true })
  autoCreateTransactions: boolean; // Auto-save or review first?

  @Column({ default: true })
  notifyOnNewTransactions: boolean;

  @Column({ type: 'jsonb', nullable: true })
  parsingPreferences: {
    minConfidenceScore?: number; // 0-1, default 0.7
    skipDuplicates?: boolean; // default true
    defaultAccountId?: string; // null = require manual selection
    categories?: {
      [senderEmail: string]: string; // Email -> default category mapping
    };
  };

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
