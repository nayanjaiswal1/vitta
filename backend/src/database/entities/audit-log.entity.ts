import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { AuditAction, AuditEntityKind } from './enums';

@Entity({ name: 'audit_logs' })
@Index(['entityKind', 'entityId', 'createdAt'])
@Index(['userId', 'createdAt'])
export class AuditLog extends BaseEntity {
  @Column({ type: 'uuid', nullable: true, name: 'user_id' })
  userId!: string | null;

  @Column({
    type: 'enum',
    enum: AuditEntityKind,
    enumName: 'audit_entity_kind',
    name: 'entity_kind',
  })
  entityKind!: AuditEntityKind;

  @Column({ type: 'uuid', name: 'entity_id' })
  entityId!: string;

  @Column({
    type: 'enum',
    enum: AuditAction,
    enumName: 'audit_action',
  })
  action!: AuditAction;

  @Column({ type: 'jsonb', nullable: true, name: 'old_value' })
  oldValue!: Record<string, unknown> | null;

  @Column({ type: 'jsonb', nullable: true, name: 'new_value' })
  newValue!: Record<string, unknown> | null;

  @Column({ type: 'inet', nullable: true, name: 'ip_address' })
  ipAddress!: string | null;

  @Column({ type: 'text', nullable: true, name: 'user_agent' })
  userAgent!: string | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;
}
