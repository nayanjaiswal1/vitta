import { BaseEntity } from '../common/base.entity';
import { JobKind, JobPriority, JobStatus } from './enums';
export declare class Job extends BaseEntity {
    userId: string | null;
    kind: JobKind;
    status: JobStatus;
    priority: JobPriority;
    payload: Record<string, unknown> | null;
    attempts: number;
    maxAttempts: number;
    scheduledAt: Date | null;
    startedAt: Date | null;
    completedAt: Date | null;
    errorMessage: string | null;
    result: Record<string, unknown> | null;
}
