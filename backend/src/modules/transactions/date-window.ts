import { BadRequestException } from '@nestjs/common';
import {
  And,
  EntityManager,
  FindManyOptions,
  FindOperator,
  FindOptionsWhere,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';
import { Transaction, UserSetting } from '@database/entities';

/**
 * The user's date window (Settings → preferences, both `YYYY-MM-DD`):
 * - `trackingStartDate`: older rows are kept and listed but left out of every calculation.
 * - `lockedUntil`: the books are closed up to and including this day; rows in it can't change.
 */
export interface DateWindow {
  trackingStartDate?: string | null;
  lockedUntil?: string | null;
}

const day = (date: Date | string) => new Date(date).toISOString().slice(0, 10);

export async function loadDateWindow(manager: EntityManager, userId: string): Promise<DateWindow> {
  const settings = await manager.getRepository(UserSetting).findOne({
    where: { userId },
    select: { id: true, preferences: true },
  });
  const prefs = (settings?.preferences ?? {}) as DateWindow;
  return { trackingStartDate: prefs.trackingStartDate, lockedUntil: prefs.lockedUntil };
}

/**
 * The first day calculations count from: the later of `from` and the user's tracking start.
 * For QueryBuilder / raw SQL calculations — pass the range start through it.
 */
export async function countedFrom(
  manager: EntityManager,
  userId: string,
  from: Date | string,
): Promise<string> {
  const { trackingStartDate } = await loadDateWindow(manager, userId);
  const d = day(from);
  return trackingStartDate && trackingStartDate > d ? trackingStartDate : d;
}

/**
 * `repo.find` for calculations (totals, trends, budgets, insights): the same options plus
 * `date >= trackingStartDate`, so rows from before tracking began are listed but never counted.
 * Account balances are deliberately not filtered — they hold the real money in the account.
 */
export async function findCounted(
  repo: Repository<Transaction>,
  options: FindManyOptions<Transaction> & {
    where: FindOptionsWhere<Transaction> | FindOptionsWhere<Transaction>[];
  },
): Promise<Transaction[]> {
  const clauses = [options.where].flat();
  const userId = clauses[0].userId as string;
  const { trackingStartDate } = await loadDateWindow(repo.manager, userId);
  if (!trackingStartDate) return repo.find(options);
  const from = MoreThanOrEqual(trackingStartDate) as FindOperator<any>;
  const counted = clauses.map((where) => ({
    ...where,
    date: where.date ? And(where.date as FindOperator<any>, from) : from,
  }));
  return repo.find({ ...options, where: Array.isArray(options.where) ? counted : counted[0] });
}

/** Why a transaction dated `date` can't be written, or null when it can. */
export function lockError({ lockedUntil }: DateWindow, date: Date | string): string | null {
  if (!lockedUntil) return null;
  const d = day(date);
  return d <= lockedUntil
    ? `Transactions up to ${lockedUntil} are locked; unlock them in Settings to change ${d}.`
    : null;
}

/** Throws when any of `dates` falls in the user's locked range. */
export async function assertDatesEditable(
  manager: EntityManager,
  userId: string,
  ...dates: (Date | string)[]
): Promise<void> {
  const window = await loadDateWindow(manager, userId);
  for (const date of dates) {
    const error = lockError(window, date);
    if (error) throw new BadRequestException(error);
  }
}
