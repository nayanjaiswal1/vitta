import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

export enum PhoneVerificationType {
  LOGIN = 'login',
  VERIFICATION = 'verification',
}

@Entity('phone_verifications')
@Index(['phone', 'type'])
@Index(['expiresAt'])
export class PhoneVerification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  phone: string;

  @Column()
  code: string;

  @Column({ type: 'enum', enum: PhoneVerificationType })
  type: PhoneVerificationType;

  @Column({ default: false })
  verified: boolean;

  @Column({ nullable: true })
  userId: string;

  @Column()
  expiresAt: Date;

  @CreateDateColumn()
  createdAt: Date;
}
