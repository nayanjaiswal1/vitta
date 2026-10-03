"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.defaultSalaryMonth = defaultSalaryMonth;
exports.buildSalaryFlow = buildSalaryFlow;
const entities_1 = require("../../database/entities");
const category_spend_1 = require("./category-spend");
const TOP_CATEGORIES = 7;
const LIST_SIZE = 5;
const SALARY_CATEGORY = /salary|payroll|wage|stipend/i;
const SALARY_ACCOUNT_TYPES = new Set([
    entities_1.AccountType.BANK,
    entities_1.AccountType.WALLET,
    entities_1.AccountType.CASH,
    entities_1.AccountType.OTHER,
]);
const SHOW_LAST_MONTH_UNTIL_DAY = 5;
function defaultSalaryMonth(today = new Date()) {
    const shown = new Date(today.getFullYear(), today.getMonth(), 1);
    if (today.getDate() <= SHOW_LAST_MONTH_UNTIL_DAY)
        shown.setMonth(shown.getMonth() - 1);
    return `${shown.getFullYear()}-${String(shown.getMonth() + 1).padStart(2, '0')}`;
}
const round2 = (n) => Math.round(n * 100) / 100;
const pctOf = (part, whole) => (whole > 0 ? round2((part / whole) * 100) : 0);
const isoDay = (date) => String(date instanceof Date ? date.toISOString() : date).slice(0, 10);
const ref = (account) => ({
    accountId: account.id,
    name: account.name,
    bankName: account.bankName,
    type: account.type,
});
function byAccount(amounts, accounts, total) {
    return [...amounts]
        .map(([id, amount]) => ({
        ...ref(accounts.get(id)),
        amount: round2(amount),
        pct: pctOf(amount, total),
    }))
        .sort((a, b) => b.amount - a.amount);
}
const add = (map, key, amount) => map.set(key, (map.get(key) ?? 0) + amount);
function buildSalaryFlow({ month, accounts, transactions, budgets = [], accountId, }) {
    const accountById = new Map(accounts.map((a) => [a.id, a]));
    const isInvestment = (id) => !!id && accountById.get(id)?.type === entities_1.AccountType.INVESTMENT;
    const incomeByAccount = new Map();
    for (const t of transactions) {
        if (t.type === entities_1.TransactionType.INCOME && !isInvestment(t.accountId)) {
            add(incomeByAccount, t.accountId, Number(t.amount));
        }
    }
    const outgoingByAccount = new Map();
    for (const t of transactions) {
        if (t.type !== entities_1.TransactionType.INCOME)
            add(outgoingByAccount, t.accountId, Number(t.amount));
    }
    const salaryAccounts = accounts
        .filter((a) => a.isActive !== false && SALARY_ACCOUNT_TYPES.has(a.type))
        .sort((a, b) => (incomeByAccount.get(b.id) ?? 0) - (incomeByAccount.get(a.id) ?? 0) ||
        (outgoingByAccount.get(b.id) ?? 0) - (outgoingByAccount.get(a.id) ?? 0))
        .map((a) => ({ ...ref(a), incomeThisMonth: round2(incomeByAccount.get(a.id) ?? 0) }));
    const salaryAccount = accountById.get(accountId ?? salaryAccounts[0]?.accountId ?? '');
    const base = { month, salaryAccounts };
    if (!salaryAccount)
        return { ...base, salaryAccount: null };
    const salaryId = salaryAccount.id;
    const accountIncome = transactions
        .filter((t) => t.type === entities_1.TransactionType.INCOME && t.accountId === salaryId)
        .sort((a, b) => Number(b.amount) - Number(a.amount));
    const labelled = accountIncome.filter((t) => SALARY_CATEGORY.test(t.category?.name ?? ''));
    const incomes = labelled.length ? labelled : accountIncome;
    const salaryReceived = incomes.reduce((sum, t) => sum + Number(t.amount), 0);
    const credit = incomes[0];
    const transfersOut = transactions.filter((t) => t.type === entities_1.TransactionType.TRANSFER &&
        t.accountId === salaryId &&
        !!t.transferToAccountId &&
        !isInvestment(t.transferToAccountId));
    const transferredTo = new Map();
    for (const t of transfersOut)
        add(transferredTo, t.transferToAccountId, Number(t.amount));
    const transferred = [...transferredTo.values()].reduce((a, b) => a + b, 0);
    const flow = new Set([salaryId, ...transferredTo.keys()]);
    const inFlow = transactions.filter((t) => flow.has(t.accountId));
    const investedIn = new Map();
    for (const t of inFlow) {
        if (t.type === entities_1.TransactionType.TRANSFER && isInvestment(t.transferToAccountId)) {
            add(investedIn, t.transferToAccountId, Number(t.amount));
        }
    }
    const invested = [...investedIn.values()].reduce((a, b) => a + b, 0);
    const expenses = inFlow.filter((t) => t.type === entities_1.TransactionType.EXPENSE);
    const spentOn = new Map();
    const categoryMap = new Map();
    for (const t of expenses) {
        add(spentOn, t.accountId, Number(t.amount));
        (0, category_spend_1.addCategorySpend)(categoryMap, t);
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
    const budgetOf = new Map();
    for (const b of budgets)
        if (b.categoryId && !budgetOf.has(b.categoryId))
            budgetOf.set(b.categoryId, b);
    const budgetSpend = new Map();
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
    const signed = (t) => t.type === entities_1.TransactionType.INCOME ? Number(t.amount) : -Number(t.amount);
    const row = (t) => ({
        id: t.id,
        date: isoDay(t.date),
        description: t.name,
        merchantName: t.merchantName,
        account: accountById.get(t.accountId)?.name ?? '',
        category: t.type === entities_1.TransactionType.TRANSFER ? 'Transfer' : (t.category?.name ?? null),
        type: t.type,
        amount: round2(signed(t)),
    });
    const newestFirst = [...inFlow].sort((a, b) => isoDay(b.date).localeCompare(isoDay(a.date)) || Number(b.amount) - Number(a.amount));
    const uncategorised = newestFirst.filter((t) => (t.type === entities_1.TransactionType.EXPENSE || t.type === entities_1.TransactionType.INCOME) &&
        !t.categoryId &&
        !t.lineItems?.length);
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
            to: accountById.get(t.transferToAccountId)?.name ?? '',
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
