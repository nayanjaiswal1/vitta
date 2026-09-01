import { SoftDeletableEntity } from '../common/base.entity';
import { ReportFormat, ReportKind } from './enums';
import { User } from './user.entity';
export declare class Report extends SoftDeletableEntity {
    userId: string;
    user: User;
    name: string;
    kind: ReportKind;
    format: ReportFormat;
    config: Record<string, unknown> | null;
    isScheduled: boolean;
    recurrenceRuleId: string | null;
}
