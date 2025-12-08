import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from './user.entity';
import { Group } from './group.entity';
import { Invitation } from './invitation.entity';

export enum LendBorrowType {
  LEND = 'lend',
  BORROW = 'borrow',
}

export enum LendBorrowStatus {
  PENDING = 'pending',
  PARTIAL = 'partial',
  SETTLED = 'settled',
}

@Entity('lend_borrow')
@Index(['userId', 'linkedUserId'])
@Index(['userId', 'status'])
export class LendBorrow {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: LendBorrowType })
  type: LendBorrowType;

  // Linked user (if registered)
  @Column({ nullable: true })
  linkedUserId: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'linkedUserId' })
  linkedUser: User;

  // Placeholder fields (for unregistered users)
  @Column()
  personName: string;

  @Column({ nullable: true })
  personEmail: string;

  @Column({ nullable: true })
  personPhone: string;

  @Column({ default: false })
  isPlaceholder: boolean;

  // Invitation (if sent)
  @Column({ nullable: true })
  invitationId: string;

  @ManyToOne(() => Invitation, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'invitationId' })
  invitation: Invitation;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  amount: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  amountPaid: number;

  @Column({ default: 'USD' })
  currency: string;

  @Column({ type: 'date' })
  date: Date;

  @Column({ type: 'date', nullable: true })
  dueDate: Date;

  @Column({ type: 'enum', enum: LendBorrowStatus, default: LendBorrowStatus.PENDING })
  status: LendBorrowStatus;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'simple-array', nullable: true })
  attachments: string[];

  @Column({ nullable: true })
  transactionId: string;

  @Column()
  userId: string;

  @ManyToOne(() => User, (user) => user.lendBorrowRecords, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ nullable: true })
  groupId: string;

  @ManyToOne(() => Group, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'groupId' })
  group: Group;

  @Column({ default: false })
  convertedToGroup: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
