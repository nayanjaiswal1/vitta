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

export enum ConnectionStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
  BLOCKED = 'blocked',
}

export enum ConnectionType {
  FRIEND = 'friend',
  LEND_BORROW = 'lend_borrow',
  GROUP_MEMBER = 'group_member',
}

@Entity('user_connections')
@Index(['userId', 'connectedUserId'], { unique: true })
@Index(['userId', 'status'])
export class UserConnection {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column()
  connectedUserId: string;

  @Column({ type: 'enum', enum: ConnectionStatus, default: ConnectionStatus.PENDING })
  status: ConnectionStatus;

  @Column({ type: 'enum', enum: ConnectionType, default: ConnectionType.FRIEND })
  type: ConnectionType;

  @Column({ type: 'text', nullable: true })
  message: string;

  @Column({ nullable: true })
  acceptedAt: Date;

  @Column({ nullable: true })
  rejectedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'connectedUserId' })
  connectedUser: User;
}
