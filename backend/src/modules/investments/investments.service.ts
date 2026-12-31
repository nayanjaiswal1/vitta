import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account, InvestmentLot, InvestmentInstrument } from '@database/entities';
import { CreateInvestmentDto, UpdateInvestmentDto } from './dto/investment.dto';
import { applyOffsetPagination } from '@common/utils/pagination';

@Injectable()
export class InvestmentsService {
  constructor(
    @InjectRepository(InvestmentLot)
    private investmentRepository: Repository<InvestmentLot>,
    @InjectRepository(Account)
    private accountRepository: Repository<Account>,
  ) {}

  /** The account must belong to this user; an id alone proves nothing. */
  private async ownAccount(accountId: string, userId: string) {
    const account = await this.accountRepository.findOne({ where: { id: accountId, userId } });
    if (!account) throw new NotFoundException('Account not found');
    return account;
  }

  async create(userId: string, createDto: CreateInvestmentDto) {
    const account = await this.ownAccount(createDto.accountId, userId);
    const investment = this.investmentRepository.create({
      ...createDto,
      quantity: String(createDto.quantity ?? 1),
      currency: createDto.currency ?? account.currency,
      userId,
    });

    return this.investmentRepository.save(investment);
  }

  async findAll(
    userId: string,
    filters?: {
      isActive?: boolean;
      search?: string;
      type?: InvestmentInstrument;
      limit?: number;
      offset?: number;
      sortBy?: string;
      sortOrder?: 'ASC' | 'DESC';
    },
  ) {
    // InvestmentLot is soft-deletable; "active" lots are simply the non-deleted
    // rows, which the query builder already excludes by default. There is no
    // dedicated isActive column, so the filter is intentionally a no-op.
    const queryBuilder = this.investmentRepository
      .createQueryBuilder('investment')
      .where('investment.userId = :userId', { userId });

    if (filters?.type) {
      queryBuilder.andWhere('investment.instrument = :type', { type: filters.type });
    }

    if (filters?.search) {
      queryBuilder.andWhere(
        '(investment.name ILIKE :search OR investment.symbol ILIKE :search OR CAST(investment.instrument AS text) ILIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    const sortField = filters?.sortBy || 'purchaseDate';
    const sortOrder = filters?.sortOrder || 'DESC';
    queryBuilder.orderBy(`investment.${sortField}`, sortOrder as 'ASC' | 'DESC');

    applyOffsetPagination(queryBuilder, { limit: filters?.limit, offset: filters?.offset });

    return queryBuilder.getMany();
  }

  async findByType(userId: string, type: InvestmentInstrument) {
    return this.investmentRepository.find({
      where: { userId, instrument: type },
      order: { purchaseDate: 'DESC' },
    });
  }

  async findOne(id: string, userId: string) {
    const investment = await this.investmentRepository.findOne({
      where: { id, userId },
    });

    if (!investment) {
      throw new NotFoundException('InvestmentLot not found');
    }

    return investment;
  }

  async update(id: string, userId: string, updateDto: UpdateInvestmentDto) {
    const investment = await this.findOne(id, userId);

    if (updateDto.accountId) await this.ownAccount(updateDto.accountId, userId);

    Object.assign(investment, updateDto);

    return this.investmentRepository.save(investment);
  }

  // Helper method to calculate returns for an investment
  private calculateReturns(investment: InvestmentLot) {
    const returns = Number(investment.currentValue) - Number(investment.investedAmount);
    const returnPercentage =
      Number(investment.investedAmount) > 0
        ? (returns / Number(investment.investedAmount)) * 100
        : 0;
    return {
      returns,
      returnPercentage: Number(returnPercentage.toFixed(2)),
    };
  }

  async remove(id: string, userId: string) {
    const investment = await this.findOne(id, userId);
    await this.investmentRepository.softDelete(investment.id);
    return investment;
  }

  async getPortfolioSummary(userId: string) {
    const investments = await this.investmentRepository.find({ where: { userId } });

    const totalInvested = investments.reduce((sum, inv) => sum + Number(inv.investedAmount), 0);
    const totalCurrent = investments.reduce((sum, inv) => sum + Number(inv.currentValue), 0);
    const totalReturns = totalCurrent - totalInvested;
    const overallReturnPercentage = totalInvested > 0 ? (totalReturns / totalInvested) * 100 : 0;

    // LedgerGroup by type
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

    const composition = Object.values(byType).map((item: any) => ({
      ...item,
      percentage: totalCurrent > 0 ? ((item.current / totalCurrent) * 100).toFixed(1) : 0,
    }));

    // Calculate returns for sorting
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

  async getPerformanceMetrics(userId: string) {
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
      averageReturn:
        investmentsWithReturns.length > 0
          ? Number(
              (
                investmentsWithReturns.reduce((sum, inv) => sum + inv.returnPercentage, 0) /
                investmentsWithReturns.length
              ).toFixed(2),
            )
          : 0,
      bestPerformer:
        investmentsWithReturns.length > 0
          ? investmentsWithReturns.reduce((best, inv) =>
              inv.returnPercentage > best.returnPercentage ? inv : best,
            )
          : null,
      worstPerformer:
        investmentsWithReturns.length > 0
          ? investmentsWithReturns.reduce((worst, inv) =>
              inv.returnPercentage < worst.returnPercentage ? inv : worst,
            )
          : null,
    };
  }
}
