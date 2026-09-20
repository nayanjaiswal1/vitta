import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import {
  Reconciliation,
  ReconciliationStatus,
  ReconciliationLine,
  ReconciliationMatchConfidence,
  Transaction,
  TransactionType,
  Account,
  AccountReconciliationStatus,
  AccountType,
} from '@database/entities';
import {
  StartReconciliationDto,
  MatchTransactionDto,
  UnmatchTransactionDto,
  CompleteReconciliationDto,
} from './dto';

@Injectable()
export class ReconciliationService {
  constructor(
    @InjectRepository(Reconciliation)
    private reconciliationRepository: Repository<Reconciliation>,
    @InjectRepository(ReconciliationLine)
    private reconciliationLineRepository: Repository<ReconciliationLine>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(Account)
    private accountRepository: Repository<Account>,
  ) {}

  async startReconciliation(userId: string, dto: StartReconciliationDto): Promise<Reconciliation> {
    const account = await this.accountRepository.findOne({ where: { id: dto.accountId, userId } });
    if (!account) throw new NotFoundException('Account not found');
    if (account.type === AccountType.CASH) {
      throw new BadRequestException(
        'Cash accounts have no external statement to reconcile against',
      );
    }

    const existing = await this.reconciliationRepository.findOne({
      where: { accountId: dto.accountId, userId, status: ReconciliationStatus.IN_PROGRESS },
    });
    if (existing)
      throw new BadRequestException(
        'An in-progress reconciliation already exists for this account',
      );

    await this.accountRepository.update(dto.accountId, {
      reconciliationStatus: AccountReconciliationStatus.IN_PROGRESS,
    });

    const reconciliation = this.reconciliationRepository.create({
      accountId: dto.accountId,
      userId,
      statementDate: new Date(dto.endDate ?? new Date()),
      statementBalance: dto.statementBalance,
      currency: account.currency ?? 'USD',
      notes: dto.notes ?? null,
      status: ReconciliationStatus.IN_PROGRESS,
    });

    return this.reconciliationRepository.save(reconciliation);
  }

  async matchTransaction(
    userId: string,
    reconciliationId: string,
    dto: MatchTransactionDto,
  ): Promise<ReconciliationLine> {
    const reconciliation = await this.findOne(reconciliationId, userId);
    if (reconciliation.status !== ReconciliationStatus.IN_PROGRESS) {
      throw new BadRequestException('Reconciliation is not in progress');
    }

    const transaction = await this.transactionRepository.findOne({
      where: { id: dto.transactionId, userId },
    });
    if (!transaction) throw new NotFoundException('Transaction not found');

    // Upsert reconciliation line
    let line = await this.reconciliationLineRepository.findOne({
      where: { reconciliationId, transactionId: dto.transactionId },
    });

    if (!line) {
      line = this.reconciliationLineRepository.create({
        reconciliationId,
        transactionId: dto.transactionId,
        isCleared: true,
        matchConfidence: dto.isManual
          ? ReconciliationMatchConfidence.MANUAL
          : ReconciliationMatchConfidence.HIGH,
        notes: dto.notes ?? null,
      });
    } else {
      line.isCleared = true;
      line.matchConfidence = ReconciliationMatchConfidence.MANUAL;
      line.notes = dto.notes ?? line.notes;
    }

    return this.reconciliationLineRepository.save(line);
  }

  async unmatchTransaction(
    userId: string,
    reconciliationId: string,
    dto: UnmatchTransactionDto,
  ): Promise<void> {
    await this.findOne(reconciliationId, userId);

    const line = await this.reconciliationLineRepository.findOne({
      where: { id: dto.reconciliationTransactionId, reconciliationId },
    });
    if (!line) throw new NotFoundException('Reconciliation line not found');

    await this.reconciliationLineRepository.remove(line);
  }

  async completeReconciliation(
    userId: string,
    reconciliationId: string,
    dto: CompleteReconciliationDto,
  ): Promise<Reconciliation> {
    const reconciliation = await this.findOne(reconciliationId, userId);
    if (reconciliation.status !== ReconciliationStatus.IN_PROGRESS) {
      throw new BadRequestException('Reconciliation is not in progress');
    }

    reconciliation.status = ReconciliationStatus.COMPLETED;
    reconciliation.completedAt = new Date();
    if (dto.notes) reconciliation.notes = dto.notes;

    await this.reconciliationRepository.save(reconciliation);

    await this.accountRepository.update(reconciliation.accountId, {
      reconciliationStatus: AccountReconciliationStatus.RECONCILED,
      lastReconciledAt: new Date(),
      lastReconciledBalance: Number(reconciliation.statementBalance),
    });

    return reconciliation;
  }

  async cancelReconciliation(userId: string, reconciliationId: string): Promise<void> {
    const reconciliation = await this.findOne(reconciliationId, userId);
    if (reconciliation.status !== ReconciliationStatus.IN_PROGRESS) {
      throw new BadRequestException('Reconciliation is not in progress');
    }

    reconciliation.status = ReconciliationStatus.CANCELLED;
    await this.reconciliationRepository.save(reconciliation);

    await this.accountRepository.update(reconciliation.accountId, {
      reconciliationStatus: AccountReconciliationStatus.NONE,
    });
  }

  async getReconciliation(userId: string, reconciliationId: string): Promise<Reconciliation> {
    const reconciliation = await this.findOne(reconciliationId, userId);
    return this.withSummary(reconciliation, userId);
  }

  // The reconciliation model here is one-sided: a line just marks one of the
  // account's own transactions as cleared against the statement. There's no
  // separate "statement transaction" record, so the summary (counts, matched
  // balance, and the pool of transactions still available to clear) is derived
  // on read rather than stored.
  private async withSummary(
    reconciliation: Reconciliation,
    userId: string,
  ): Promise<Reconciliation & Record<string, unknown>> {
    const [account, lines, accountTransactions] = await Promise.all([
      this.accountRepository.findOne({ where: { id: reconciliation.accountId, userId } }),
      this.reconciliationLineRepository.find({
        where: { reconciliationId: reconciliation.id },
        relations: ['transaction'],
        order: { createdAt: 'DESC' },
      }),
      this.transactionRepository.find({
        where: { accountId: reconciliation.accountId, userId },
        order: { date: 'DESC' },
      }),
    ]);

    const clearedTransactionIds = new Set(lines.map((line) => line.transactionId));
    const availableTransactions = accountTransactions.filter(
      (t) => !clearedTransactionIds.has(t.id),
    );

    const signedAmount = (t: Transaction) =>
      t.type === TransactionType.EXPENSE ? -Number(t.amount) : Number(t.amount);
    const reconciledBalance = lines.reduce(
      (sum, line) => sum + (line.transaction ? signedAmount(line.transaction) : 0),
      0,
    );
    // Statement balance is always a non-negative magnitude (DB-enforced); credit
    // card / loan balances are stored as negative internally, so flip the sign
    // before comparing to avoid a false "discrepancy" of double the real amount.
    const isLiability = !!account && [AccountType.CARD, AccountType.LOAN].includes(account.type);
    const comparableBalance = isLiability ? -reconciledBalance : reconciledBalance;
    const difference = Number(reconciliation.statementBalance) - comparableBalance;

    return {
      ...reconciliation,
      reconciliationLines: lines,
      availableTransactions,
      matchedCount: lines.length,
      unmatchedCount: availableTransactions.length,
      statementTransactionCount: lines.length + availableTransactions.length,
      reconciledBalance,
      difference,
    };
  }

  async getReconciliationHistory(userId: string, accountId: string): Promise<Reconciliation[]> {
    const account = await this.accountRepository.findOne({ where: { id: accountId, userId } });
    if (!account) throw new NotFoundException('Account not found');

    return this.reconciliationRepository.find({
      where: { accountId, userId },
      order: { createdAt: 'DESC' },
      relations: ['account'],
    });
  }

  async getReconciliationLines(
    userId: string,
    reconciliationId: string,
  ): Promise<ReconciliationLine[]> {
    await this.findOne(reconciliationId, userId);
    return this.reconciliationLineRepository.find({
      where: { reconciliationId },
      relations: ['transaction'],
    });
  }

  async autoMatchTransactions(
    userId: string,
    reconciliationId: string,
  ): Promise<{ matched: number }> {
    const reconciliation = await this.findOne(reconciliationId, userId);
    if (reconciliation.status !== ReconciliationStatus.IN_PROGRESS) {
      throw new BadRequestException('Reconciliation is not in progress');
    }

    // Find uncleared transactions for this account up to statement date
    const transactions = await this.transactionRepository.find({
      where: { accountId: reconciliation.accountId, userId },
    });

    // Find already reconciled transaction IDs
    const existingLines = await this.reconciliationLineRepository.find({
      where: { reconciliationId },
    });
    const reconciledIds = new Set(existingLines.map((l) => l.transactionId));

    const toMatch = transactions.filter((t) => !reconciledIds.has(t.id));
    let matched = 0;

    for (const tx of toMatch) {
      const line = this.reconciliationLineRepository.create({
        reconciliationId,
        transactionId: tx.id,
        isCleared: false,
        matchConfidence: ReconciliationMatchConfidence.LOW,
      });
      await this.reconciliationLineRepository.save(line);
      matched++;
    }

    return { matched };
  }

  private async findOne(reconciliationId: string, userId: string): Promise<Reconciliation> {
    const reconciliation = await this.reconciliationRepository.findOne({
      where: { id: reconciliationId, userId },
    });
    if (!reconciliation) throw new NotFoundException('Reconciliation not found');
    return reconciliation;
  }
}
