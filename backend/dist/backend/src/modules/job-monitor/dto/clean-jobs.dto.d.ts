import { JobStatus } from '@database/entities';
export declare class CleanJobsDto {
    status?: JobStatus;
    olderThanDays?: number;
    limit?: number;
}
