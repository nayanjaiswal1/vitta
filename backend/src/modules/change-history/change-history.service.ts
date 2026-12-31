import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, MoreThanOrEqual, Repository } from 'typeorm';
import { Account, ChangeRecord, ChangeSet, Transaction } from '@database/entities';
import { TransactionsService } from '../transactions/transactions.service';
import { GroupsService } from '../groups/groups.service';
import { restoreMarks } from './verification-marks';

/** Page size of `list`; the frontend treats a full page as "there may be older changes". */
const LIST_LIMIT = 50;

export interface RevertResult {
  reverted: string[];
  /** What the reverted sets had done, added up. */
  summary: Record<string, number>;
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
    private readonly groupsService: GroupsService,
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

  async list(userId: string, source?: string, offset = 0) {
    const sets = await this.changeSetRepository.find({
      where: { userId, ...(source && { source }) },
      order: { createdAt: 'DESC' },
      take: LIST_LIMIT,
      skip: offset,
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

    const result: RevertResult = { reverted: [], summary: {}, failures: [] };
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
      for (const [key, n] of Object.entries(set.summary ?? {})) {
        result.summary[key] = (result.summary[key] ?? 0) + n;
      }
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
    if (entity === 'verification') {
      await restoreMarks(this.transactionRepository, userId, { id, before });
      return;
    }
    if (entity === 'transaction') {
      if (action === 'create') {
        const live = await this.transactionRepository.findOne({
          where: { id, userId },
          select: { id: true, ledgerEntryId: true },
        });
        // A row recorded with a person takes its ledger entry with it, or their balance keeps it.
        if (live?.ledgerEntryId) await this.groupsService.deleteSplit(userId, id);
        if (live) await this.transactionsService.remove(id, userId);
      } else if (action === 'update') {
        await this.transactionsService.update(id, userId, before as never);
      } else {
        await this.transactionsService.restore(id, userId);
      }
      return;
    }

    if (action === 'create') {
      const inUse = await this.transactionRepository.exists({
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

function messageOf(error: unknown): string {
  const response = (error as { response?: { message?: unknown } })?.response?.message;
  if (typeof response === 'string') return response;
  if (Array.isArray(response)) return response.join(', ');
  return error instanceof Error ? error.message : 'Unknown error';
}
