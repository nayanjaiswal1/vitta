import { BaseEntity } from '../common/base.entity';
import { AuditAction, AuditEntityKind } from './enums';
export declare class AuditLog extends BaseEntity {
    userId: string | null;
    entityKind: AuditEntityKind;
    entityId: string;
    action: AuditAction;
    oldValue: Record<string, unknown> | null;
    newValue: Record<string, unknown> | null;
    ipAddress: string | null;
    userAgent: string | null;
    metadata: Record<string, unknown> | null;
}
