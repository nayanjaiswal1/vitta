"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvestmentsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
let InvestmentsService = class InvestmentsService {
    constructor(investmentRepository) {
        this.investmentRepository = investmentRepository;
    }
    async create(userId, createDto) {
        const investment = this.investmentRepository.create({
            ...createDto,
            userId,
        });
        return this.investmentRepository.save(investment);
    }
    async findAll(userId, filters) {
        const DEFAULT_LIMIT = 50;
        const MAX_LIMIT = 1000;
        const queryBuilder = this.investmentRepository
            .createQueryBuilder('investment')
            .where('investment.userId = :userId', { userId });
        if (filters?.type) {
            queryBuilder.andWhere('investment.instrument = :type', { type: filters.type });
        }
        if (filters?.search) {
            queryBuilder.andWhere('(investment.name ILIKE :search OR investment.symbol ILIKE :search OR investment.instrument ILIKE :search)', { search: `%${filters.search}%` });
        }
        const sortField = filters?.sortBy || 'purchaseDate';
        const sortOrder = filters?.sortOrder || 'DESC';
        queryBuilder.orderBy(`investment.${sortField}`, sortOrder);
        queryBuilder
            .take(Math.min(filters?.limit || DEFAULT_LIMIT, MAX_LIMIT))
            .skip(filters?.offset || 0);
        return queryBuilder.getMany();
    }
    async findByType(userId, type) {
        return this.investmentRepository.find({
            where: { userId, instrument: type },
            order: { purchaseDate: 'DESC' },
        });
    }
    async findOne(id, userId) {
        const investment = await this.investmentRepository.findOne({
            where: { id, userId },
        });
        if (!investment) {
            throw new common_1.NotFoundException('InvestmentLot not found');
        }
        return investment;
    }
    async update(id, userId, updateDto) {
        const investment = await this.findOne(id, userId);
        Object.assign(investment, updateDto);
        return this.investmentRepository.save(investment);
    }
    calculateReturns(investment) {
        const returns = Number(investment.currentValue) - Number(investment.investedAmount);
        const returnPercentage = Number(investment.investedAmount) > 0
            ? (returns / Number(investment.investedAmount)) * 100
            : 0;
        return {
            returns,
            returnPercentage: Number(returnPercentage.toFixed(2)),
        };
    }
    async remove(id, userId) {
        const investment = await this.findOne(id, userId);
        await this.investmentRepository.softDelete(investment.id);
        return investment;
    }
    async getPortfolioSummary(userId) {
        const investments = await this.investmentRepository.find({ where: { userId } });
        const totalInvested = investments.reduce((sum, inv) => sum + Number(inv.investedAmount), 0);
        const totalCurrent = investments.reduce((sum, inv) => sum + Number(inv.currentValue), 0);
        const totalReturns = totalCurrent - totalInvested;
        const overallReturnPercentage = totalInvested > 0 ? (totalReturns / totalInvested) * 100 : 0;
        const byType = investments.reduce((acc, inv) => {
            const calculated = this.calculateReturns(inv);
            if (!acc[inv.instrument]) {
                acc[inv.instrument] = {
                    type: inv.instrument,
                    count: 0,
                    invested: 0,
                    current: 0,
                    returns: 0,
                };
            }
            acc[inv.instrument].count++;
            acc[inv.instrument].invested += Number(inv.investedAmount);
            acc[inv.instrument].current += Number(inv.currentValue);
            acc[inv.instrument].returns += calculated.returns;
            return acc;
        }, {});
        const composition = Object.values(byType).map((item) => ({
            ...item,
            percentage: totalCurrent > 0 ? ((item.current / totalCurrent) * 100).toFixed(1) : 0,
        }));
        const investmentsWithReturns = investments.map((inv) => ({
            ...inv,
            ...this.calculateReturns(inv),
        }));
        return {
            summary: {
                totalInvestments: investments.length,
                totalInvested: Number(totalInvested.toFixed(2)),
                totalCurrent: Number(totalCurrent.toFixed(2)),
                totalReturns: Number(totalReturns.toFixed(2)),
                overallReturnPercentage: Number(overallReturnPercentage.toFixed(2)),
            },
            composition,
            topPerformers: investmentsWithReturns
                .sort((a, b) => b.returnPercentage - a.returnPercentage)
                .slice(0, 5)
                .map((inv) => ({
                id: inv.id,
                name: inv.name,
                type: inv.instrument,
                returnPercentage: inv.returnPercentage,
                returns: inv.returns,
            })),
        };
    }
    async getPerformanceMetrics(userId) {
        const investments = await this.investmentRepository.find({ where: { userId } });
        const investmentsWithReturns = investments.map((inv) => ({
            ...inv,
            ...this.calculateReturns(inv),
        }));
        const profitable = investmentsWithReturns.filter((inv) => inv.returns > 0);
        const losing = investmentsWithReturns.filter((inv) => inv.returns < 0);
        return {
            profitableInvestments: profitable.length,
            losingInvestments: losing.length,
            averageReturn: investmentsWithReturns.length > 0
                ? Number((investmentsWithReturns.reduce((sum, inv) => sum + inv.returnPercentage, 0) /
                    investmentsWithReturns.length).toFixed(2))
                : 0,
            bestPerformer: investmentsWithReturns.length > 0
                ? investmentsWithReturns.reduce((best, inv) => inv.returnPercentage > best.returnPercentage ? inv : best)
                : null,
            worstPerformer: investmentsWithReturns.length > 0
                ? investmentsWithReturns.reduce((worst, inv) => inv.returnPercentage < worst.returnPercentage ? inv : worst)
                : null,
        };
    }
};
exports.InvestmentsService = InvestmentsService;
exports.InvestmentsService = InvestmentsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.InvestmentLot)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], InvestmentsService);
//# sourceMappingURL=investments.service.js.map