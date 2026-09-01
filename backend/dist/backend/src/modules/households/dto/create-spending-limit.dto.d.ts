import { LimitPeriod, LimitType } from '../entities/spending-limit.entity';
export declare class CreateSpendingLimitDto {
    amount: number;
    period: LimitPeriod;
    type: LimitType;
    categoryId?: string;
    accountId?: string;
    memberId?: string;
    notificationThreshold?: number;
    startDate?: Date;
    endDate?: Date;
}
