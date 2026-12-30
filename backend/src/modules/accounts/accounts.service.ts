import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Account, AccountType, Transaction } from '@database/entities';
import { encrypt, decrypt } from '@common/utils/encryption.util';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '@database/entities';
import { CreateAccountDto, UpdateAccountDto } from './dto/account.dto';
import { balanceEffectAfter } from '../transactions/balance-effects';

export interface AccountFilters {
  searchTerm?: string;
  accountType?: string;
  reconciliationStatus?: string;
  minBalance?: number;
  maxBalance?: number;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  /** Archived accounts (isActive: false) are excluded unless this is true. */
  includeArchived?: boolean;
}

/** Part of the total balance sitting in investment accounts (money put in, not spendable). */
const INVESTED_BALANCE_SQL = `COALESCE(SUM(account.balance) FILTER (WHERE account.type = '${AccountType.INVESTMENT}'), 0)`;

@Injectable()
export class AccountsService {
  private readonly logger = new Logger(AccountsService.name);

  // Columns allowed for sorting to prevent SQL injection
  private readonly SORTABLE_COLUMNS = new Set([
    'name',
    'balance',
    'type',
    'createdAt',
    'updatedAt',
    'reconciliationStatus',
  ]);

  constructor(
    @InjectRepository(Account)
    private accountRepository: Repository<Account>,
    private dataSource: DataSource,
    private auditService: AuditService,
  ) {}

  async create(userId: string, createDto: CreateAccountDto) {
    const accountData: Partial<Account> = {
      name: createDto.name,
      type: createDto.type,
      balance: createDto.balance,
      currency: createDto.currency,
      bankName: createDto.institution,
      accountNumberLast4: createDto.accountNumber,
      description: createDto.description,
      statementPassword: createDto.statementPassword,
      ifscCode: createDto.ifscCode,
      matchingKeywords: createDto.matchingKeywords,
      userId,
    };

    if (accountData.statementPassword) {
      accountData.statementPassword = encrypt(accountData.statementPassword);
    }

    const account = this.accountRepository.create(accountData);
    const saved = await this.accountRepository.save(account);

    this.auditService
      .createAuditLog({
        userId,
        action: AuditAction.CREATE,
        entityType: 'Account',
        entityId: saved.id,
        newValues: { name: saved.name, type: saved.type, balance: saved.balance },
        description: `Created account: ${saved.name}`,
      })
      .catch((err) => this.logger.error('Failed to create audit log', err));

    return saved;
  }

  async findAll(userId: string, filters: AccountFilters = {}) {
    const {
      searchTerm,
      accountType,
      reconciliationStatus,
      minBalance,
      maxBalance,
      page = 1,
      limit = 50,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      includeArchived = false,
    } = filters;

    const safeSort = this.SORTABLE_COLUMNS.has(sortBy) ? sortBy : 'createdAt';

    const qb = this.accountRepository
      .createQueryBuilder('account')
      .where('account.userId = :userId', { userId });

    if (!includeArchived) {
      qb.andWhere('account.isActive = true');
    }

    // Full-text search on name and bankName
    if (searchTerm) {
      qb.andWhere('(LOWER(account.name) LIKE :term OR LOWER(account.bankName) LIKE :term)', {
        term: `%${searchTerm.toLowerCase()}%`,
      });
    }

    if (accountType) {
      qb.andWhere('account.type = :accountType', { accountType });
    }

    if (reconciliationStatus) {
      qb.andWhere('account.reconciliationStatus = :reconciliationStatus', {
        reconciliationStatus,
      });
    }

    if (minBalance !== undefined && !isNaN(minBalance)) {
      qb.andWhere('account.balance >= :minBalance', { minBalance });
    }

    if (maxBalance !== undefined && !isNaN(maxBalance)) {
      qb.andWhere('account.balance <= :maxBalance', { maxBalance });
    }

    // Summary query (runs on filtered set without pagination)
    const summaryQb = qb
      .clone()
      .select([
        'COUNT(*) AS "totalAccounts"',
        'COALESCE(SUM(account.balance), 0) AS "totalBalance"',
        `${INVESTED_BALANCE_SQL} AS "investedBalance"`,
      ]);

    // Paginated results
    const offset = (page - 1) * limit;
    qb.orderBy(`account.${safeSort}`, sortOrder).skip(offset).take(limit);

    const [summaryRaw, accounts] = await Promise.all([summaryQb.getRawOne(), qb.getMany()]);

    const decrypted = accounts.map((account) => this.decryptAccountPassword(account));

    return {
      accounts: decrypted,
      summary: {
        totalAccounts: parseInt(summaryRaw?.totalAccounts ?? '0', 10),
        totalBalance: parseFloat(summaryRaw?.totalBalance ?? '0'),
        investedBalance: parseFloat(summaryRaw?.investedBalance ?? '0'),
      },
      pagination: {
        page,
        limit,
        total: parseInt(summaryRaw?.totalAccounts ?? '0', 10),
        totalPages: Math.ceil(parseInt(summaryRaw?.totalAccounts ?? '0', 10) / limit),
        hasNextPage: page * limit < parseInt(summaryRaw?.totalAccounts ?? '0', 10),
      },
    };
  }

  /**
   * `includeInactive` is for genuine historical reads (viewing an archived account's detail
   * page, an MCP id-lookup) — everywhere an account is resolved to receive new activity
   * (create/update a transaction, budget refs, balance writes) should leave this false so an
   * archived account can't quietly re-enter use just because its id is still known.
   */
  async findOne(id: string, userId: string, opts: { includeInactive?: boolean } = {}) {
    const account = await this.accountRepository.findOne({ where: { id, userId } });
    if (!account || (!account.isActive && !opts.includeInactive)) {
      throw new NotFoundException('Account not found');
    }
    return this.decryptAccountPassword(account);
  }

  /** Detail-page read: the account plus the balance its transactions alone add up to. */
  async findDetail(id: string, userId: string) {
    const account = await this.findOne(id, userId, { includeInactive: true });
    // Every transaction is dated after day 1, so this sums them all through balance-effects.
    const calculatedBalance = await balanceEffectAfter(
      this.accountRepository.manager,
      userId,
      id,
      '0001-01-01',
    );
    return { ...account, calculatedBalance };
  }

  async update(id: string, userId: string, updateDto: UpdateAccountDto) {
    const account = await this.accountRepository.findOne({ where: { id, userId } });
    if (!account) throw new NotFoundException('Account not found');

    const oldValues = {
      name: account.name,
      type: account.type,
      balance: account.balance,
      description: account.description,
    };

    const updateData: Partial<Account> = {
      ...(updateDto.name !== undefined && { name: updateDto.name }),
      ...(updateDto.type !== undefined && { type: updateDto.type }),
      // Setting the balance by hand is a reconciliation: stamp when and to what.
      ...(updateDto.balance !== undefined && {
        balance: updateDto.balance,
        lastReconciledAt: new Date(),
        lastReconciledBalance: updateDto.balance,
      }),
      ...(updateDto.currency !== undefined && { currency: updateDto.currency }),
      ...(updateDto.institution !== undefined && { bankName: updateDto.institution }),
      ...(updateDto.accountNumber !== undefined && {
        accountNumberLast4: updateDto.accountNumber,
      }),
      ...(updateDto.description !== undefined && { description: updateDto.description }),
      ...(updateDto.statementPassword !== undefined && {
        statementPassword: updateDto.statementPassword,
      }),
      ...(updateDto.ifscCode !== undefined && { ifscCode: updateDto.ifscCode }),
    };

    if (updateData.statementPassword) {
      updateData.statementPassword = encrypt(updateData.statementPassword);
    }

    Object.assign(account, updateData);
    const saved = await this.accountRepository.save(account);

    await this.auditService.createAuditLog({
      userId,
      action: AuditAction.UPDATE,
      entityType: 'Account',
      entityId: saved.id,
      oldValues,
      newValues: {
        name: saved.name,
        type: saved.type,
        balance: saved.balance,
        description: saved.description,
      },
      description: `Updated account: ${saved.name}`,
    });

    return saved;
  }

  /**
   * Archive (soft delete): hides the account from normal listings/pickers and blocks new
   * transactions against it, but keeps it and every transaction that already references it
   * fully intact for historical reports. This is the safe default action — most "delete this
   * account" requests actually mean this, not hardDelete.
   */
  async archive(id: string, userId: string) {
    const account = await this.accountRepository.findOne({ where: { id, userId } });
    if (!account) throw new NotFoundException('Account not found');

    const accountName = account.name;
    account.isActive = false;
    const saved = await this.accountRepository.save(account);

    await this.auditService.createAuditLog({
      userId,
      action: AuditAction.DELETE,
      entityType: 'Account',
      entityId: saved.id,
      newValues: { name: accountName, isActive: false },
      description: `Archived account: ${accountName}`,
    });

    return saved;
  }

  /** Reverses `archive` — the account becomes usable for new transactions again. */
  async restore(id: string, userId: string) {
    const account = await this.accountRepository.findOne({ where: { id, userId } });
    if (!account) throw new NotFoundException('Account not found');

    account.isActive = true;
    const saved = await this.accountRepository.save(account);

    await this.auditService.createAuditLog({
      userId,
      action: AuditAction.UPDATE,
      entityType: 'Account',
      entityId: saved.id,
      newValues: { isActive: true },
      description: `Restored account: ${saved.name}`,
    });

    return saved;
  }

  /**
   * True, permanent delete — only allowed when the account has never had a transaction, so
   * there's nothing to lose. Anything with history must be archived instead: deleting it
   * would silently corrupt past reports/analytics that reference it.
   */
  async hardDelete(id: string, userId: string) {
    const account = await this.accountRepository.findOne({ where: { id, userId } });
    if (!account) throw new NotFoundException('Account not found');

    const transactionCount = await this.dataSource
      .getRepository(Transaction)
      .count({ where: { accountId: id, userId } });

    if (transactionCount > 0) {
      throw new BadRequestException(
        `Cannot permanently delete "${account.name}" — it has ${transactionCount} transaction${transactionCount === 1 ? '' : 's'}. Archive it instead, or delete those transactions first.`,
      );
    }

    await this.accountRepository.remove(account);

    await this.auditService.createAuditLog({
      userId,
      action: AuditAction.DELETE,
      entityType: 'Account',
      entityId: id,
      newValues: { name: account.name, permanentlyDeleted: true },
      description: `Permanently deleted account: ${account.name}`,
    });

    return { deleted: true };
  }

  async getSummary(userId: string) {
    const result = await this.accountRepository
      .createQueryBuilder('account')
      .where('account.userId = :userId', { userId })
      .select('COUNT(*)', 'totalAccounts')
      .addSelect('COALESCE(SUM(account.balance), 0)', 'totalBalance')
      .addSelect(INVESTED_BALANCE_SQL, 'investedBalance')
      .getRawOne();

    return {
      totalAccounts: parseInt(result?.totalAccounts ?? '0', 10),
      totalBalance: parseFloat(result?.totalBalance ?? '0'),
      investedBalance: parseFloat(result?.investedBalance ?? '0'),
    };
  }

  async updateBalance(accountId: string, amount: number, userId: string) {
    const account = await this.accountRepository.findOne({
      where: { id: accountId, userId },
    });

    if (!account) {
      throw new ForbiddenException('Account not found or access denied');
    }

    const result = await this.accountRepository.increment({ id: accountId }, 'balance', amount);

    if (result.affected === 0) {
      throw new InternalServerErrorException('Failed to update balance');
    }

    this.logger.log(`Balance updated for account ${accountId}: ${amount > 0 ? '+' : ''}${amount}`);
    return result;
  }

  async getStatementPassword(accountId: string, userId: string): Promise<string | null> {
    const account = await this.accountRepository.findOne({
      where: { id: accountId, userId },
      select: { id: true, statementPassword: true },
    });

    if (!account || !account.statementPassword) return null;

    try {
      return decrypt(account.statementPassword);
    } catch (error) {
      this.logger.error(`Failed to decrypt password for account ${accountId}`, error);
      throw new InternalServerErrorException(
        'Failed to retrieve account password. The encryption key may have changed.',
      );
    }
  }

  async saveStatementPassword(accountId: string, userId: string, password: string): Promise<void> {
    const account = await this.accountRepository.findOne({ where: { id: accountId, userId } });
    if (!account) throw new NotFoundException('Account not found');

    account.statementPassword = password ? encrypt(password) : null;
    await this.accountRepository.save(account);

    this.logger.log(
      `Statement password ${password ? 'saved' : 'removed'} for account ${accountId}`,
    );
  }

  async createTempAccount(
    userId: string,
    source: string,
    accountInfo: { name?: string; type?: string; accountNumber?: string; bankName?: string },
  ): Promise<Account> {
    const tempAccount = this.accountRepository.create({
      userId,
      name: accountInfo.name || `Temp Account (${source})`,
      type: (accountInfo.type as AccountType) || AccountType.BANK,
      balance: 0,
      isTemporary: true,
      tempAccountSource: source,
      accountNumberLast4: accountInfo.accountNumber,
      bankName: accountInfo.bankName,
      description: `Temporary account created from ${source}. Please link to an existing account or convert to permanent.`,
    });

    const saved = await this.accountRepository.save(tempAccount);
    this.logger.log(`Created temporary account ${saved.id} from source: ${source}`);
    return saved;
  }

  async linkTempAccount(
    userId: string,
    tempAccountId: string,
    targetAccountId: string,
  ): Promise<{ movedTransactions: number }> {
    return this.dataSource.transaction(async (manager) => {
      const tempAccount = await manager.findOne(Account, {
        where: { id: tempAccountId, userId, isTemporary: true },
      });
      if (!tempAccount) throw new NotFoundException('Temporary account not found');

      const targetAccount = await manager.findOne(Account, {
        where: { id: targetAccountId, userId },
      });
      if (!targetAccount) throw new NotFoundException('Target account not found');

      const result = await manager.update(
        Transaction,
        { accountId: tempAccountId },
        { accountId: targetAccountId },
      );

      tempAccount.linkedToAccountId = targetAccountId;
      tempAccount.isActive = false;
      await manager.save(tempAccount);

      const movedCount = result.affected || 0;
      this.logger.log(
        `Linked temp account ${tempAccountId} to ${targetAccountId}, moved ${movedCount} transactions`,
      );
      return { movedTransactions: movedCount };
    });
  }

  async convertTempToPermanent(userId: string, tempAccountId: string): Promise<Account> {
    const tempAccount = await this.accountRepository.findOne({
      where: { id: tempAccountId, userId, isTemporary: true },
    });
    if (!tempAccount) throw new NotFoundException('Temporary account not found');

    tempAccount.isTemporary = false;
    tempAccount.description = tempAccount.description?.replace(
      /Temporary account created from.*Please link to an existing account or convert to permanent\./,
      'Account converted from temporary to permanent.',
    );

    const saved = await this.accountRepository.save(tempAccount);
    this.logger.log(`Converted temporary account ${tempAccountId} to permanent`);
    return saved;
  }

  async getTempAccounts(userId: string): Promise<Account[]> {
    return this.accountRepository.find({
      where: { userId, isTemporary: true },
      order: { createdAt: 'DESC' },
    });
  }

  private decryptAccountPassword(account: Account): Account & { statementPassword: string | null } {
    let decryptedPassword: string | null = null;
    if (account.statementPassword) {
      try {
        decryptedPassword = decrypt(account.statementPassword);
      } catch (error) {
        this.logger.error(`Failed to decrypt password for account ${account.id}`, error);
      }
    }
    return { ...account, statementPassword: decryptedPassword };
  }
}
