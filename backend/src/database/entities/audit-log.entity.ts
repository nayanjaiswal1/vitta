import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

export enum AuditAction {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LOGIN = 'login',
  LOGOUT = 'logout',
  EXPORT = 'export',
  IMPORT = 'import',
  // Household management
  HOUSEHOLD_CREATED = 'HOUSEHOLD_CREATED',
  HOUSEHOLD_UPDATED = 'HOUSEHOLD_UPDATED',
  HOUSEHOLD_DELETED = 'HOUSEHOLD_DELETED',
  OWNERSHIP_TRANSFERRED = 'OWNERSHIP_TRANSFERRED',
  // Member management
  INVITATION_CREATED = 'INVITATION_CREATED',
  INVITATION_ACCEPTED = 'INVITATION_ACCEPTED',
  INVITATION_REVOKED = 'INVITATION_REVOKED',
  MEMBER_ROLE_UPDATED = 'MEMBER_ROLE_UPDATED',
  MEMBER_REMOVED = 'MEMBER_REMOVED',
  MEMBER_LEFT = 'MEMBER_LEFT',
  MEMBER_SUSPENDED = 'MEMBER_SUSPENDED',
  MEMBER_UNSUSPENDED = 'MEMBER_UNSUSPENDED',
  // Allowance management
  ALLOWANCE_CREATED = 'ALLOWANCE_CREATED',
  ALLOWANCE_UPDATED = 'ALLOWANCE_UPDATED',
  ALLOWANCE_DELETED = 'ALLOWANCE_DELETED',
  ALLOWANCE_PAID = 'ALLOWANCE_PAID',
  // Spending limit management
  SPENDING_LIMIT_CREATED = 'SPENDING_LIMIT_CREATED',
  SPENDING_LIMIT_UPDATED = 'SPENDING_LIMIT_UPDATED',
  SPENDING_LIMIT_DELETED = 'SPENDING_LIMIT_DELETED',
  // Privacy management
  PRIVACY_RULE_CREATED = 'PRIVACY_RULE_CREATED',
  PRIVACY_RULE_REMOVED = 'PRIVACY_RULE_REMOVED',
}

@Entity('audit_logs')
@Index(['userId', 'createdAt'])
@Index(['entityType', 'entityId'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column({ type: 'enum', enum: AuditAction })
  action: AuditAction;

  @Column()
  entityType: string;

  @Column({ nullable: true })
  entityId: string;

  @Column({ type: 'jsonb', nullable: true })
  oldValues: Record<string, unknown>;

  @Column({ type: 'jsonb', nullable: true })
  newValues: Record<string, unknown>;

  @Column({ nullable: true })
  ipAddress: string;

  @Column({ nullable: true })
  userAgent: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @CreateDateColumn()
  createdAt: Date;
}
