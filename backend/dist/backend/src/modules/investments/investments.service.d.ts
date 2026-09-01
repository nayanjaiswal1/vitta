import { Repository } from 'typeorm';
import { InvestmentLot, InvestmentInstrument } from '@database/entities';
import { CreateInvestmentDto, UpdateInvestmentDto } from './dto/investment.dto';
export declare class InvestmentsService {
    private investmentRepository;
    constructor(investmentRepository: Repository<InvestmentLot>);
    create(userId: string, createDto: CreateInvestmentDto): Promise<InvestmentLot>;
    findAll(userId: string, filters?: {
        isActive?: boolean;
        search?: string;
        type?: InvestmentInstrument;
        limit?: number;
        offset?: number;
        sortBy?: string;
        sortOrder?: 'ASC' | 'DESC';
    }): Promise<InvestmentLot[]>;
    findByType(userId: string, type: InvestmentInstrument): Promise<InvestmentLot[]>;
    findOne(id: string, userId: string): Promise<InvestmentLot>;
    update(id: string, userId: string, updateDto: UpdateInvestmentDto): Promise<InvestmentLot>;
    private calculateReturns;
    remove(id: string, userId: string): Promise<InvestmentLot>;
    getPortfolioSummary(userId: string): Promise<{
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
    getPerformanceMetrics(userId: string): Promise<{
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
}
