import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  AccountType,
  CategoryKind,
  LedgerSplitType,
  Transaction,
  TransactionType,
  User,
} from '@database/entities';
import { round2 } from '@database/common';
import { AccountsService } from '../accounts/accounts.service';
import { CategoriesService } from '../categories/categories.service';
import { GroupsService } from '../groups/groups.service';
import { TransactionsService } from './transactions.service';
import { BulkApplyTransactionsDto, BulkSplitDto, BulkTheyPaidDto } from './dto/transaction.dto';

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
 * runs the edits + deletes through `bulkApply`, then the splits and settlements with people.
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
    // A row turned into a settlement is money with a person: when the AI forgot its split, link it
    // to the person named on the row (their one-to-one is reused or created); no name → ask.
    const splits = [...(dto.splits ?? [])];
    const linked = new Set(splits.map((x) => x.transactionId));
    const needsPerson: { id: string; error: string }[] = [];
    for (const u of rawUpdates) {
      if (u.type !== 'settlement' || linked.has(u.id)) continue;
      const person = typeof u.name === 'string' ? u.name.trim() : '';
      if (person) splits.push({ transactionId: u.id, with: [person] });
      else needsPerson.push({ id: u.id, error: 'Settlement needs the person it was with' });
    }
    const splitErrors = [
      ...(await this.applyPeople(userId, splits, dto.theyPaid ?? [])),
      ...needsPerson,
    ];
    const allErrors = [...errors, ...(result.errors ?? [])];
    return {
      ...result,
      errors: allErrors.length ? allErrors : undefined,
      splitCount: splits.length + (dto.theyPaid?.length ?? 0) - splitErrors.length,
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
      select: { id: true, type: true },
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

  /**
   * The splits, then the expenses people paid for me. Each reuses the person's one-to-one (or the
   * named group) or creates it; the group list is re-read after a create so the next row with
   * that person lands in the same group.
   */
  private async applyPeople(userId: string, splits: BulkSplitDto[], theyPaid: BulkTheyPaidDto[]) {
    const errors: { id: string; error: string }[] = [];
    if (!splits.length && !theyPaid.length) return errors;
    let groups = await this.groupsService.findAllWithMembers(userId, { limit: MAX_GROUPS });
    const run = async (
      id: string,
      people: string[],
      groupName: string | undefined,
      write: (target: GroupTarget) => Promise<unknown>,
    ) => {
      try {
        const group = this.findGroup(groups, people, groupName, userId);
        await write(this.groupTarget(people, groupName, userId, group));
        if (!group) {
          groups = await this.groupsService.findAllWithMembers(userId, { limit: MAX_GROUPS });
        }
      } catch (error) {
        errors.push({ id, error: (error as Error).message });
      }
    };

    const rows = splits.length
      ? await this.transactionRepository.find({
          where: { userId, id: In(splits.map((s) => s.transactionId)) },
          select: { id: true, type: true, amount: true },
        })
      : [];
    const byId = new Map(rows.map((t) => [t.id, t]));
    for (const split of splits) {
      await run(split.transactionId, split.with, split.group, (target) => {
        const tx = byId.get(split.transactionId);
        if (!tx) throw new Error('Transaction not found');
        if (tx.type === TransactionType.TRANSFER) throw new Error('a transfer cannot be split');
        return this.groupsService.splitTransaction(
          userId,
          tx.id,
          splitPayload(split, tx, userId, target),
        );
      });
    }

    if (theyPaid.length) {
      const { currency } = await this.transactionRepository.manager.findOneOrFail(User, {
        where: { id: userId },
        select: { id: true, currency: true },
      });
      for (const [index, entry] of theyPaid.entries()) {
        await run(`theyPaid:${index}`, [entry.paidBy], entry.group, ({ base, refs }) => {
          const mine = round2(Math.min(Math.max(entry.myShare ?? entry.amount, 0), entry.amount));
          const theirs = round2(entry.amount - mine);
          return this.groupsService.addEntry(
            userId,
            {
              ...base,
              paidByMemberId: refs[0],
              splitType: LedgerSplitType.EXACT,
              splits: {
                ...(mine > 0 ? { [userId]: mine } : {}),
                ...(theirs > 0 ? { [refs[0]]: theirs } : {}),
              },
            },
            { description: entry.name, amount: entry.amount, currency, date: new Date(entry.date) },
          );
        });
      }
    }
    return errors;
  }

  /** The named group, else the one-to-one whose other member is this person. */
  private findGroup(
    groups: GroupWithMembers[],
    people: string[],
    groupName: string | undefined,
    me: string,
  ) {
    if (groupName) return groups.find((g) => key(g.name) === key(groupName));
    if (people.length !== 1) return undefined;
    const person = key(people[0]);
    return groups.find(
      (g) =>
        g.type === 'one_to_one' &&
        g.members.some((m) => m.userId !== me && key(m.displayLabel) === person),
    );
  }

  /** The group to write to (existing, or created with these people) and each person's member ref. */
  private groupTarget(
    people: string[],
    groupName: string | undefined,
    me: string,
    group?: GroupWithMembers,
  ): GroupTarget {
    if (!group) {
      return {
        refs: people.map((_, i) => `new:${i}`),
        base: {
          newGroup: {
            name: groupName || people.join(', '),
            participants: people.map((displayName) => ({ displayName })),
          },
        },
      };
    }
    const idByName = new Map(
      group.members.filter((m) => m.userId !== me).map((m) => [key(m.displayLabel), m.id]),
    );
    return {
      refs: people.map((name) => {
        const id = idByName.get(key(name));
        if (!id) throw new Error(`${name} isn't in ${group.name}`);
        return id;
      }),
      base: { groupId: group.id },
    };
  }
}

type GroupTarget = {
  base: { groupId: string } | { newGroup: { name: string; participants: object[] } };
  refs: string[];
};

/**
 * A settlement row links to the person as a payment (its sign says which way); money received
 * as income was paid by them for me; an expense is split with my share (0 = I lent it all).
 */
function splitPayload(
  split: BulkSplitDto,
  tx: Pick<Transaction, 'type' | 'amount'>,
  me: string,
  { base, refs }: GroupTarget,
) {
  const amount = Math.abs(Number(tx.amount));
  if (tx.type === TransactionType.SETTLEMENT || tx.type === TransactionType.INCOME) {
    if (refs.length !== 1) throw new Error('Money paid to or from people needs one person');
  }
  if (tx.type === TransactionType.SETTLEMENT) {
    return { ...base, withMemberId: refs[0], splitType: LedgerSplitType.EXACT };
  }
  if (tx.type === TransactionType.INCOME) {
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
