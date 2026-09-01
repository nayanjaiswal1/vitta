import { JobStatus } from '@database/entities';
type JobType = string;
export declare class JobQueryDto {
    status?: JobStatus;
    type?: JobType;
    queueName?: string;
    userId?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
}
export {};
