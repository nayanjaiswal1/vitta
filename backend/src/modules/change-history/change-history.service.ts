import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, MoreThanOrEqual, Repository } from 'typeorm';
import { Account, ChangeRecord, ChangeSet, Transaction } from '@database/entities';
import { TransactionsService } from '../transactions/transactions.service';

const LIST_LIMIT = 50;

/** The transaction fields a batch change may overwrite — enough to put a row back as it was. */
export function transactionSnapshot(
  t: Pick<Transaction, 'accountId' | 'transferToAccountId' | 'type' | 'amount' | 'date'>,
): Record<string, unknown> {
  const date =
    typeof t.date === 'string' ? (t.date as string).slice(0, 10) : isoDay(t.date as Date);
  return {
    accountId: t.accountId,
    transferToAccountId: t.transferToAccountId,
    type: t.type,
    amount: Number(t.amount),
    date,
  };
}

export interface RevertResult {
  reverted: string[];
  failures: { changeSetId: string; entity: string; id: string; message: string }[];
}

/**
 * Generic versioning for batch changes. A feature records what it did as a ChangeSet; the user
 * can later go back to the state before any set. Going back past a set also undoes every newer
 * one (newest first), so no later change is left pointing at rows that no longer exist.
 */
@Injectable()
export class ChangeHistoryService {
  constructor(
    @InjectRepository(ChangeSet) private readonly changeSetRepository: Repository<ChangeSet>,
    @InjectRepository(Account) private readonly accountRepository: Repository<Account>,
    @InjectRepository(Transaction) private readonly transactionRepository: Repository<Transaction>,
    private readonly transactionsService: TransactionsService,
  ) {}

  async record(
    userId: string,
    source: string,
    label: string,
    changes: ChangeRecord[],
    summary: Record<string, number> = {},
  ): Promise<ChangeSet | null> {
    if (!changes.length) return null;
    return this.changeSetRepository.save(
      this.changeSetRepository.create({
        userId,
        source,
        label: label.slice(0, 255),
        changes,
        summary,
      }),
    );
  }

  async list(userId: string, source?: string) {
    const sets = await this.changeSetRepository.find({
      where: { userId, ...(source && { source }) },
      order: { createdAt: 'DESC' },
      take: LIST_LIMIT,
    });
    return sets.map(({ changes, ...set }) => ({ ...set, changeCount: changes.length }));
  }

  async revert(userId: string, id: string): Promise<RevertResult> {
    const target = await this.changeSetRepository.findOne({ where: { id, userId } });
    if (!target) throw new NotFoundException('Change not found');
    if (target.revertedAt) throw new BadRequestException('This change was already reverted');

    const toRevert = await this.changeSetRepository.find({
      where: { userId, revertedAt: IsNull(), createdAt: MoreThanOrEqual(target.createdAt) },
      order: { createdAt: 'DESC' },
    });

    const result: RevertResult = { reverted: [], failures: [] };
    for (const set of toRevert) {
      const failures = await this.revertOne(userId, set);
      if (failures.length) {
        // Stop here: reverting an older set on top of a half-reverted newer one could clash.
        // Every step is idempotent, so the user can simply retry.
        result.failures.push(...failures.map((f) => ({ changeSetId: set.id, ...f })));
        break;
      }
      await this.changeSetRepository.update(set.id, { revertedAt: new Date() });
      result.reverted.push(set.id);
    }
    return result;
  }

  private async revertOne(userId: string, set: ChangeSet) {
    const failures: { entity: string; id: string; message: string }[] = [];
    for (const change of [...set.changes].reverse()) {
      try {
        await this.undo(userId, change);
      } catch (error) {
        failures.push({ entity: change.entity, id: change.id, message: messageOf(error) });
      }
    }
    return failures;
  }

  private async undo(userId: string, { entity, id, action, before }: ChangeRecord) {
    if (entity === 'transaction') {
      if (action === 'create') {
        const live = await this.transactionRepository.exist({ where: { id, userId } });
        if (live) await this.transactionsService.remove(id, userId);
      } else if (action === 'update') {
        await this.transactionsService.update(id, userId, before as never);
      } else {
        await this.transactionsService.restore(id, userId);
      }
      return;
    }

    if (action === 'create') {
      const inUse = await this.transactionRepository.exist({
        where: [
          { userId, accountId: id },
          { userId, transferToAccountId: id },
        ],
      });
      if (inUse) {
        throw new BadRequestException('The account has other transactions now; left in place');
      }
      await this.accountRepository.softDelete({ id, userId });
    } else if (action === 'update') {
      await this.accountRepository.update({ id, userId }, before as never);
    } else {
      await this.accountRepository.restore({ id, userId });
    }
  }
}

function isoDay(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function messageOf(error: unknown): string {
  const response = (error as { response?: { message?: unknown } })?.response?.message;
  if (typeof response === 'string') return response;
  if (Array.isArray(response)) return response.join(', ');
  return error instanceof Error ? error.message : 'Unknown error';
}
