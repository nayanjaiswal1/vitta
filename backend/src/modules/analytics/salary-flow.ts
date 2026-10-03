import {
  AccountType,
  TransactionType,
  type Account,
  type Budget,
  type Transaction,
} from '@database/entities';
import { addCategorySpend, type CategorySpend } from './category-spend';
import type { SalaryFlow, SalaryFlowAccount } from '../../../../shared/types/salary-flow';

/** Categories shown by name; the rest are summed into "Others". */
const TOP_CATEGORIES = 7;
const LIST_SIZE = 5;
/** Income categories that mean salary. */
const SALARY_CATEGORY = /salary|payroll|wage|stipend/i;
/** Where a salary can be credited. */
const SALARY_ACCOUNT_TYPES = new Set<AccountType>([
  AccountType.BANK,
  AccountType.WALLET,
  AccountType.CASH,
  AccountType.OTHER,
]);

/** For the first days of a month the salary usually isn't in yet, so last month is shown. */
const SHOW_LAST_MONTH_UNTIL_DAY = 5;

/** YYYY-MM to show when none is asked for. */
export function defaultSalaryMonth(today = new Date()) {
  const shown = new Date(today.getFullYear(), today.getMonth(), 1);
  if (today.getDate() <= SHOW_LAST_MONTH_UNTIL_DAY) shown.setMonth(shown.getMonth() - 1);
  return `${shown.getFullYear()}-${String(shown.getMonth() + 1).padStart(2, '0')}`;
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const pctOf = (part: number, whole: number) => (whole > 0 ? round2((part / whole) * 100) : 0);
const isoDay = (date: Date | string) =>
  String(date instanceof Date ? date.toISOString() : date).slice(0, 10);

const ref = (account: Account): SalaryFlowAccount => ({
  accountId: account.id,
  name: account.name,
  bankName: account.bankName,
  type: account.type,
});

/** Groups amounts by account, largest first, each with its share of the total. */
function byAccount(amounts: Map<string, number>, accounts: Map<string, Account>, total: number) {
  return [...amounts]
    .map(([id, amount]) => ({
      ...ref(accounts.get(id)!),
      amount: round2(amount),
      pct: pctOf(amount, total),
    }))
    .sort((a, b) => b.amount - a.amount);
}

const add = (map: Map<string, number>, key: string, amount: number) =>
  map.set(key, (map.get(key) ?? 0) + amount);

/**
 * Where one month's salary went: credited to the salary account, moved to the user's other
 * accounts, spent, invested, and what's left. "The flow" is the salary account plus every
 * account it sent money to that month; spending and investing are counted on those accounts.
 *
 * The salary account is the one asked for, else the account that received the most income
 * that month (investment accounts excluded).
 */
export function buildSalaryFlow({
  month,
  accounts,
  transactions,
  budgets = [],
  accountId,
}: {
  /** YYYY-MM */
  month: string;
  accounts: Account[];
  /** Every transaction of the month, with category, lineItems.category and account. */
  transactions: Transaction[];
  /** Active category budgets of the month; the first one on a category claims its spending. */
  budgets?: Budget[];
  accountId?: string;
}): SalaryFlow {
  const accountById = new Map(accounts.map((a) => [a.id, a]));
  const isInvestment = (id: string | null | undefined) =>
    !!id && accountById.get(id)?.type === AccountType.INVESTMENT;

  const incomeByAccount = new Map<string, number>();
  for (const t of transactions) {
    if (t.type === TransactionType.INCOME && !isInvestment(t.accountId)) {
      add(incomeByAccount, t.accountId, Number(t.amount));
    }
  }
  // Money leaving each account, so a month with no income still lands on the account in use.
  const outgoingByAccount = new Map<string, number>();
  for (const t of transactions) {
    if (t.type !== TransactionType.INCOME) add(outgoingByAccount, t.accountId, Number(t.amount));
  }
  // Accounts a salary can land in: most income this month first, then most spending.
  const salaryAccounts = accounts
    .filter((a) => a.isActive !== false && SALARY_ACCOUNT_TYPES.has(a.type))
    .sort(
      (a, b) =>
        (incomeByAccount.get(b.id) ?? 0) - (incomeByAccount.get(a.id) ?? 0) ||
        (outgoingByAccount.get(b.id) ?? 0) - (outgoingByAccount.get(a.id) ?? 0),
    )
    .map((a) => ({ ...ref(a), incomeThisMonth: round2(incomeByAccount.get(a.id) ?? 0) }));

  const salaryAccount = accountById.get(accountId ?? salaryAccounts[0]?.accountId ?? '');
  const base = { month, salaryAccounts };
  if (!salaryAccount) return { ...base, salaryAccount: null };
  const salaryId = salaryAccount.id;

  const accountIncome = transactions
    .filter((t) => t.type === TransactionType.INCOME && t.accountId === salaryId)
    .sort((a, b) => Number(b.amount) - Number(a.amount));
  // Interest, refunds and the like aren't salary; when some income is labelled as salary,
  // count only that.
  const labelled = accountIncome.filter((t) => SALARY_CATEGORY.test(t.category?.name ?? ''));
  const incomes = labelled.length ? labelled : accountIncome;
  const salaryReceived = incomes.reduce((sum, t) => sum + Number(t.amount), 0);
  const credit = incomes[0];

  // Money moved from the salary account to the user's own (non-investment) accounts.
  const transfersOut = transactions.filter(
    (t) =>
      t.type === TransactionType.TRANSFER &&
      t.accountId === salaryId &&
      !!t.transferToAccountId &&
      !isInvestment(t.transferToAccountId),
  );
  const transferredTo = new Map<string, number>();
  for (const t of transfersOut) add(transferredTo, t.transferToAccountId!, Number(t.amount));
  const transferred = [...transferredTo.values()].reduce((a, b) => a + b, 0);

  const flow = new Set([salaryId, ...transferredTo.keys()]);
  const inFlow = transactions.filter((t) => flow.has(t.accountId));

  const investedIn = new Map<string, number>();
  for (const t of inFlow) {
    if (t.type === TransactionType.TRANSFER && isInvestment(t.transferToAccountId)) {
      add(investedIn, t.transferToAccountId!, Number(t.amount));
    }
  }
  const invested = [...investedIn.values()].reduce((a, b) => a + b, 0);

  // Refunds are negative expenses, so they net out here.
  const expenses = inFlow.filter((t) => t.type === TransactionType.EXPENSE);
  const spentOn = new Map<string, number>();
  const categoryMap = new Map<string, CategorySpend>();
  for (const t of expenses) {
    add(spentOn, t.accountId, Number(t.amount));
    addCategorySpend(categoryMap, t);
  }
  const spent = [...spentOn.values()].reduce((a, b) => a + b, 0);

  const ranked = [...categoryMap.entries()]
    .map(([id, c]) => ({ categoryId: id === 'uncategorized' ? null : id, ...c }))
    .filter((c) => c.amount > 0)
    .sort((a, b) => b.amount - a.amount);
  const rest = ranked.slice(TOP_CATEGORIES);
  const others = rest.reduce((sum, c) => sum + c.amount, 0);
  const categories = [
    ...ranked.slice(0, TOP_CATEGORIES),
    ...(others > 0
      ? [
          {
            categoryId: null,
            // Uncategorised spending in the tail has no id; the rest are opened together.
            categoryIds: rest.flatMap((c) => (c.categoryId ? [c.categoryId] : [])),
            name: 'Others',
            icon: null,
            color: null,
            amount: others,
            count: 0,
          },
        ]
      : []),
  ].map(({ count: _count, ...c }) => ({
    ...c,
    amount: round2(c.amount),
    pct: pctOf(c.amount, spent),
  }));

  const budgetOf = new Map<string, Budget>();
  for (const b of budgets)
    if (b.categoryId && !budgetOf.has(b.categoryId)) budgetOf.set(b.categoryId, b);
  const budgetSpend = new Map<
    string | null,
    { categoryId: string | null; name: string; amount: number }
  >();
  for (const [categoryId, c] of categoryMap) {
    const budget = budgetOf.get(categoryId);
    const key = budget?.id ?? null;
    const entry = budgetSpend.get(key) ?? {
      categoryId: budget?.categoryId ?? null,
      name: budget?.name ?? 'No budget',
      amount: 0,
    };
    entry.amount += c.amount;
    budgetSpend.set(key, entry);
  }
  const spentByBudget = [...budgetSpend]
    .map(([budgetId, b]) => ({
      budgetId,
      ...b,
      amount: round2(b.amount),
      pct: pctOf(b.amount, spent),
    }))
    .filter((b) => b.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const signed = (t: Transaction) =>
    t.type === TransactionType.INCOME ? Number(t.amount) : -Number(t.amount);
  const row = (t: Transaction) => ({
    id: t.id,
    date: isoDay(t.date),
    description: t.name,
    merchantName: t.merchantName,
    account: accountById.get(t.accountId)?.name ?? '',
    category: t.type === TransactionType.TRANSFER ? 'Transfer' : (t.category?.name ?? null),
    type: t.type,
    amount: round2(signed(t)),
  });
  const newestFirst = [...inFlow].sort(
    (a, b) => isoDay(b.date).localeCompare(isoDay(a.date)) || Number(b.amount) - Number(a.amount),
  );
  const uncategorised = newestFirst.filter(
    (t) =>
      (t.type === TransactionType.EXPENSE || t.type === TransactionType.INCOME) &&
      !t.categoryId &&
      !t.lineItems?.length,
  );

  return {
    ...base,
    salaryAccount: ref(salaryAccount),
    currency: salaryAccount.currency,
    salaryReceived: round2(salaryReceived),
    salaryCredit: credit
      ? {
          id: credit.id,
          date: isoDay(credit.date),
          description: credit.description,
          amount: round2(Number(credit.amount)),
        }
      : null,
    transferred: { amount: round2(transferred), pct: pctOf(transferred, salaryReceived) },
    transfers: byAccount(transferredTo, accountById, transferred),
    transferDetails: transfersOut
      .sort((a, b) => isoDay(a.date).localeCompare(isoDay(b.date)))
      .map((t) => ({
        id: t.id,
        date: isoDay(t.date),
        from: salaryAccount.name,
        to: accountById.get(t.transferToAccountId!)?.name ?? '',
        amount: round2(Number(t.amount)),
      })),
    spent: { amount: round2(spent), pct: pctOf(spent, salaryReceived) },
    invested: { amount: round2(invested), pct: pctOf(invested, salaryReceived) },
    remaining: {
      amount: round2(salaryReceived - spent - invested),
      pct: pctOf(salaryReceived - spent - invested, salaryReceived),
    },
    usedFor: {
      expensesPct: pctOf(spent, spent + invested),
      investmentsPct: pctOf(invested, spent + invested),
    },
    categories,
    spentByAccount: byAccount(spentOn, accountById, spent),
    spentByBudget,
    investments: byAccount(investedIn, accountById, invested),
    recentTransactions: newestFirst.slice(0, LIST_SIZE).map(row),
    needsAttention: {
      count: uncategorised.length,
      items: uncategorised.slice(0, LIST_SIZE).map(row),
    },
  };
}
