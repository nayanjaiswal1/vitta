import { BaseEntity } from '../common/base.entity';
import { Report } from './report.entity';
import { User } from './user.entity';
export declare class ReportShare extends BaseEntity {
    reportId: string;
    report: Report;
    sharedWithUserId: string;
    sharedWithUser: User;
    canEdit: boolean;
}
