import { BaseEntity } from '../common/base.entity';
import { JobLogLevel } from './enums';
import { Job } from './job.entity';
export declare class JobLog extends BaseEntity {
    jobId: string;
    job: Job;
    level: JobLogLevel;
    message: string;
    data: Record<string, unknown> | null;
}
