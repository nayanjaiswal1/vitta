import { Job } from 'bull';
import { CategoriesService } from './categories.service';
import { JobMonitorService } from '../job-monitor/job-monitor.service';
import { RecalibrationAction } from './dto/recalibration.dto';
export interface CategoryRecalibrationJobData {
    userId: string;
    actions: RecalibrationAction[];
}
export declare class CategoryRecalibrationProcessor {
    private readonly categoriesService;
    private readonly jobMonitorService;
    private readonly logger;
    constructor(categoriesService: CategoriesService, jobMonitorService: JobMonitorService);
    handleApplyRecalibration(job: Job<CategoryRecalibrationJobData>): Promise<{
        applied: {
            type: RecalibrationAction["type"];
            summary: string;
        }[];
        skipped: {
            type: RecalibrationAction["type"];
            reason: string;
        }[];
    }>;
    onActive(job: Job<CategoryRecalibrationJobData>): void;
    onCompleted(job: Job<CategoryRecalibrationJobData>): void;
    onFailed(job: Job<CategoryRecalibrationJobData>, error: Error): void;
}
