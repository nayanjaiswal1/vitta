import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { AccountType, CategoryKind, LedgerSplitType, Transaction } from '@database/entities';
import { round2 } from '@database/common';
import { AccountsService } from '../accounts/accounts.service';
import { CategoriesService } from '../categories/categories.service';
import { GroupsService } from '../groups/groups.service';
import { TransactionsService } from './transactions.service';
import { BulkApplyTransactionsDto, BulkSplitDto } from './dto/transaction.dto';

/** Parent for a new category the AI gave none for (mirrors the frontend's AI-edit rule). */
const FALLBACK_PARENT_CATEGORY = 'Other';
const MAX_GROUPS = 1000;

const key = (name: unknown) => String(name).trim().toLowerCase();

/** Even split with the rounding remainder on the first key, so shares always sum exactly. */
function splitEqually(amount: number, keys: string[]): Record<string, number> {
  if (keys.length === 0) return {};
  const base = Math.floor((amount / keys.length) * 100) / 100;
  const remainder = round2(amount - base * keys.length);
  return Object.fromEntries(keys.map((k, i) => [k, i === 0 ? round2(base + remainder) : base]));
}

type GroupWithMembers = Awaited<ReturnType<GroupsService['findAllWithMembers']>>[number];

/**
 * Everything "AI sync & edit" applies, in one request: creates the new accounts/categories the
 * AI proposed, turns account/category names into ids with one lookup each (not one per row),
 * runs the edits + deletes through `bulkApply`, then the splits with people.
 */
@Injectable()
export class AiBulkApplyService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
    private readonly transactionsService: TransactionsService,
    private readonly accountsService: AccountsService,
    private readonly categoriesService: CategoriesService,
    private readonly groupsService: GroupsService,
  ) {}

  async apply(userId: string, dto: BulkApplyTransactionsDto) {
    const rawUpdates = dto.updates ?? [];
    const accountIdByName = await this.accountIds(userId, dto);
    const categoryIdByName = new Map(
      (await this.categoriesService.findAll(userId)).map((c) => [key(c.name), c.id]),
    );
    const typeById = await this.typesOf(
      rawUpdates.filter((u) => u.category !== undefined && u.type === undefined).map((u) => u.id),
    );

    const errors: { id: string; error: string }[] = [];
    const updates = [];
    for (const { category, account, toAccount, ...patch } of rawUpdates) {
      try {
        // An unknown account name is dropped rather than guessed.
        if (account !== undefined && accountIdByName.has(key(account))) {
          patch.accountId = accountIdByName.get(key(account));
        }
        if (toAccount !== undefined && accountIdByName.has(key(toAccount))) {
          patch.transferToAccountId = accountIdByName.get(key(toAccount));
        }
        if (category !== undefined) {
          const kind = (patch.type ?? typeById.get(patch.id)) === 'income' ? 'income' : 'expense';
          patch.categoryId = await this.categoryId(
            userId,
            category,
            kind as CategoryKind,
            dto,
            categoryIdByName,
          );
        }
        updates.push(patch);
      } catch (error) {
        errors.push({ id: patch.id, error: (error as Error).message });
      }
    }

    const result = await this.transactionsService.bulkApply(userId, {
      updates,
      deleteIds: dto.deleteIds,
    });
    // Splits run after the edits (amount/type may have changed); not part of the change set.
    const splitErrors = await this.applySplits(userId, dto.splits ?? []);
    const allErrors = [...errors, ...(result.errors ?? [])];
    return {
      ...result,
      errors: allErrors.length ? allErrors : undefined,
      splitCount: (dto.splits?.length ?? 0) - splitErrors.length,
      splitErrors,
    };
  }

  /** Creates `newAccounts`, returns every account's id by lower-cased name. */
  private async accountIds(userId: string, dto: BulkApplyTransactionsDto) {
    const { accounts } = await this.accountsService.findAll(userId, { limit: MAX_GROUPS });
    const idByName = new Map<string, string>(accounts.map((a) => [key(a.name), a.id]));
    for (const account of dto.newAccounts ?? []) {
      if (idByName.has(key(account.name))) continue;
      const created = await this.accountsService.create(userId, {
        name: account.name,
        type: account.type as AccountType,
        balance: 0,
      });
      idByName.set(key(account.name), created.id);
    }
    return idByName;
  }

  private async typesOf(ids: string[]) {
    if (!ids.length) return new Map<string, string>();
    const rows = await this.transactionRepository.find({
      where: { id: In(ids) },
      select: ['id', 'type'],
    });
    return new Map(rows.map((t) => [t.id, t.type as string]));
  }

  /** The category's id; one the AI invented is created under its parent (itself created if new). */
  private async categoryId(
    userId: string,
    name: unknown,
    type: CategoryKind,
    dto: BulkApplyTransactionsDto,
    idByName: Map<string, string>,
  ) {
    const k = key(name);
    if (!idByName.has(k)) {
      const parentName =
        dto.newCategories?.find((c) => key(c.name) === k)?.parent || FALLBACK_PARENT_CATEGORY;
      const parentKey = key(parentName);
      if (!idByName.has(parentKey)) {
        const parent = await this.categoriesService.create(userId, { name: parentName, type });
        idByName.set(parentKey, parent.id);
      }
      const created = await this.categoriesService.create(userId, {
        name: String(name),
        type,
        parentId: idByName.get(parentKey),
      });
      idByName.set(k, created.id);
    }
    return idByName.get(k);
  }

  private async applySplits(userId: string, splits: BulkSplitDto[]) {
    const errors: { id: string; error: string }[] = [];
    if (!splits.length) return errors;
    const [groups, rows] = await Promise.all([
      this.groupsService.findAllWithMembers(userId, { limit: MAX_GROUPS }),
      this.transactionRepository.find({
        where: { userId, id: In(splits.map((s) => s.transactionId)) },
        select: ['id', 'type', 'amount'],
      }),
    ]);
    const byId = new Map(rows.map((t) => [t.id, t]));

    for (const split of splits) {
      try {
        const tx = byId.get(split.transactionId);
        if (!tx) throw new Error('Transaction not found');
        if (tx.type === 'transfer') throw new Error('a transfer cannot be split');
        const payload = this.splitPayload(
          split,
          Math.abs(Number(tx.amount)),
          tx.type === 'income',
          userId,
          this.findGroup(groups, split, userId),
        );
        await this.groupsService.splitTransaction(userId, split.transactionId, payload);
      } catch (error) {
        errors.push({ id: split.transactionId, error: (error as Error).message });
      }
    }
    return errors;
  }

  /** The named group, else the one-to-one whose other member is this person. */
  private findGroup(groups: GroupWithMembers[], split: BulkSplitDto, me: string) {
    if (split.group) return groups.find((g) => key(g.name) === key(split.group));
    if (split.with.length !== 1) return undefined;
    const person = key(split.with[0]);
    return groups.find(
      (g) =>
        g.type === 'one_to_one' &&
        g.members.some((m) => m.userId !== me && key(m.displayLabel) === person),
    );
  }

  private splitPayload(
    split: BulkSplitDto,
    amount: number,
    isIncome: boolean,
    me: string,
    group?: GroupWithMembers,
  ) {
    let base: { groupId: string } | { newGroup: { name: string; participants: object[] } };
    let refs: string[];
    if (group) {
      const idByName = new Map(
        group.members.filter((m) => m.userId !== me).map((m) => [key(m.displayLabel), m.id]),
      );
      refs = split.with.map((name) => {
        const id = idByName.get(key(name));
        if (!id) throw new Error(`${name} isn't in ${group.name}`);
        return id;
      });
      base = { groupId: group.id };
    } else {
      refs = split.with.map((_, i) => `new:${i}`);
      base = {
        newGroup: {
          name: split.group || split.with.join(', '),
          participants: split.with.map((displayName) => ({ displayName })),
        },
      };
    }

    if (isIncome) {
      if (refs.length !== 1) throw new Error('Money received can only come from one person');
      return {
        ...base,
        paidByMemberId: refs[0],
        splitType: LedgerSplitType.EXACT,
        splits: { [me]: amount },
      };
    }
    const mine = round2(Math.min(Math.max(split.myShare ?? amount / (refs.length + 1), 0), amount));
    return {
      ...base,
      paidByMemberId: me,
      splitType: LedgerSplitType.EXACT,
      splits: { ...(mine > 0 ? { [me]: mine } : {}), ...splitEqually(round2(amount - mine), refs) },
    };
  }
}
