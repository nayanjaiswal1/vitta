import { InvestmentsService } from './investments.service';
import { CreateInvestmentDto, UpdateInvestmentDto } from './dto/investment.dto';
import { InvestmentInstrument } from '@database/entities';
export declare class InvestmentsController {
    private readonly investmentsService;
    constructor(investmentsService: InvestmentsService);
    create(userId: string, createDto: CreateInvestmentDto): Promise<import("@database/entities").InvestmentLot>;
    findAll(userId: string, isActive?: boolean, search?: string, type?: InvestmentInstrument, limit?: number, offset?: number, sortBy?: string, sortOrder?: 'ASC' | 'DESC'): Promise<import("@database/entities").InvestmentLot[]>;
    getPortfolio(userId: string): Promise<{
        summary: {
            totalInvestments: number;
            totalInvested: number;
            totalCurrent: number;
            totalReturns: number;
            overallReturnPercentage: number;
        };
        composition: any[];
        topPerformers: {
            id: string;
            name: string;
            type: InvestmentInstrument;
            returnPercentage: number;
            returns: number;
        }[];
    }>;
    getPerformance(userId: string): Promise<{
        profitableInvestments: number;
        losingInvestments: number;
        averageReturn: number;
        bestPerformer: {
            returns: number;
            returnPercentage: number;
            userId: string;
            user: import("@database/entities").User;
            accountId: string;
            account: import("@database/entities").Account;
            name: string;
            symbol: string | null;
            instrument: InvestmentInstrument;
            quantity: string;
            investedAmount: number;
            currentValue: number;
            currency: string;
            purchaseDate: Date;
            maturityDate: Date | null;
            broker: string | null;
            externalAccountRef: string | null;
            priceUpdatedAt: Date | null;
            metadata: Record<string, unknown> | null;
            notes: string | null;
            deletedAt: Date | null;
            id: string;
            createdAt: Date;
            updatedAt: Date;
        };
        worstPerformer: {
            returns: number;
            returnPercentage: number;
            userId: string;
            user: import("@database/entities").User;
            accountId: string;
            account: import("@database/entities").Account;
            name: string;
            symbol: string | null;
            instrument: InvestmentInstrument;
            quantity: string;
            investedAmount: number;
            currentValue: number;
            currency: string;
            purchaseDate: Date;
            maturityDate: Date | null;
            broker: string | null;
            externalAccountRef: string | null;
            priceUpdatedAt: Date | null;
            metadata: Record<string, unknown> | null;
            notes: string | null;
            deletedAt: Date | null;
            id: string;
            createdAt: Date;
            updatedAt: Date;
        };
    }>;
    findByType(userId: string, type: InvestmentInstrument): Promise<import("@database/entities").InvestmentLot[]>;
    findOne(id: string, userId: string): Promise<import("@database/entities").InvestmentLot>;
    update(id: string, userId: string, updateDto: UpdateInvestmentDto): Promise<import("@database/entities").InvestmentLot>;
    remove(id: string, userId: string): Promise<import("@database/entities").InvestmentLot>;
}
