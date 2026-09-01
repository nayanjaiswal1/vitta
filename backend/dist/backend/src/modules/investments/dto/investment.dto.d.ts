import { InvestmentInstrument } from '@database/entities';
export declare class CreateInvestmentDto {
    name: string;
    type: InvestmentInstrument;
    investedAmount: number;
    currentValue: number;
    purchaseDate: string;
    maturityDate?: string;
    broker?: string;
    accountNumber?: string;
    notes?: string;
    currency?: string;
}
export declare class UpdateInvestmentDto {
    name?: string;
    currentValue?: number;
    maturityDate?: string;
    broker?: string;
    notes?: string;
    isActive?: boolean;
}
