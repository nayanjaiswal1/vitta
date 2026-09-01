import { AllowanceFrequency } from '../entities/allowance.entity';
export declare class CreateAllowanceDto {
    amount: number;
    frequency: AllowanceFrequency;
    memberId: string;
    description?: string;
    autoCreate?: boolean;
    payoutAccountId?: string;
    startDate?: Date;
    nextPaymentDate?: Date;
}
