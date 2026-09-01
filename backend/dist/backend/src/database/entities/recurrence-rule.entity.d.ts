import { BaseEntity } from '../common/base.entity';
import { RecurrencePeriod, RecurrenceStatus } from './enums';
import { User } from './user.entity';
export declare class RecurrenceRule extends BaseEntity {
    userId: string;
    user: User;
    period: RecurrencePeriod;
    interval: number;
    daysOfWeek: number[] | null;
    dayOfMonth: number | null;
    startDate: Date;
    endDate: Date | null;
    maxOccurrences: number | null;
    occurrencesCompleted: number;
    lastRunAt: Date | null;
    nextRunAt: Date | null;
    status: RecurrenceStatus;
    template: Record<string, unknown>;
    templateKind: string;
}
