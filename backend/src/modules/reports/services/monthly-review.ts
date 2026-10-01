/** Spending for one category in the reviewed month, next to the month before. */
export interface CategoryMonth {
  category: string;
  amount: number;
  count: number;
  previousAmount: number;
  /** % change vs the previous month; null when there was no spending then. */
  changePercent: number | null;
}

/** A category budget for the month and what was spent against it. */
export interface BudgetUse {
  name: string;
  limit: number;
  spent: number;
}

export interface MonthlyReview {
  /** 0–100. */
  score: number;
  rating: 'Excellent' | 'Good' | 'Fair' | 'Needs attention';
  /** What went well / badly, one line each. */
  highlights: string[];
  suggestions: string[];
}

interface ReviewInput {
  income: number;
  expenses: number;
  previousExpenses: number;
  categories: CategoryMonth[];
  budgets: BudgetUse[];
}

const pct = (n: number) => `${Math.round(n)}%`;

/**
 * Rule-based health review of one month. Score weights: savings rate 40, spending vs last
 * month 20, budgets kept 25, spread across categories 15. Text uses percentages only, so it
 * needs no currency formatting.
 */
export function reviewMonth({
  income,
  expenses,
  previousExpenses,
  categories,
  budgets,
}: ReviewInput): MonthlyReview {
  if (income <= 0 && expenses === 0) {
    return {
      score: 0,
      rating: 'Needs attention',
      highlights: ['No transactions recorded this month.'],
      suggestions: ['Add or import this month’s transactions to get a review.'],
    };
  }

  const highlights: string[] = [];
  const suggestions: string[] = [];
  let score = 0;

  // Savings rate (40)
  if (income <= 0) {
    score += 10;
    highlights.push('No income recorded this month.');
    suggestions.push('Record your salary/income so the savings rate can be measured.');
  } else {
    const rate = ((income - expenses) / income) * 100;
    if (rate >= 20) {
      score += 40;
      highlights.push(`You saved ${pct(rate)} of your income.`);
    } else if (rate >= 10) {
      score += 30;
      highlights.push(`You saved ${pct(rate)} of your income.`);
      suggestions.push('Aim to save at least 20% of income — trim one or two top categories.');
    } else if (rate >= 0) {
      score += 15;
      highlights.push(`You saved only ${pct(rate)} of your income.`);
      suggestions.push('Savings are below 10% — set a fixed amount aside right after payday.');
    } else {
      highlights.push(`You spent ${pct(-rate)} more than you earned.`);
      suggestions.push('Spending exceeded income — cut back on non-essentials next month.');
    }
  }

  // Spending vs last month (20)
  if (previousExpenses > 0) {
    const change = ((expenses - previousExpenses) / previousExpenses) * 100;
    if (change <= 0) {
      score += 20;
      highlights.push(`Spending is down ${pct(-change)} on last month.`);
    } else {
      score += change <= 10 ? 15 : change <= 25 ? 8 : 0;
      highlights.push(`Spending is up ${pct(change)} on last month.`);
    }
  } else {
    score += 10;
  }
  categories
    .filter((c) => c.changePercent !== null && c.changePercent > 25 && c.amount > 0)
    .sort((a, b) => b.amount - b.previousAmount - (a.amount - a.previousAmount))
    .slice(0, 3)
    .forEach((c) =>
      suggestions.push(`${c.category} is up ${pct(c.changePercent!)} on last month — check why.`),
    );

  // Budgets (25)
  if (budgets.length === 0) {
    score += 10;
    const top = categories
      .slice(0, 3)
      .map((c) => c.category)
      .join(', ');
    if (top) suggestions.push(`Set monthly budgets for your top categories (${top}).`);
  } else {
    const over = budgets.filter((b) => b.spent > b.limit);
    score += Math.round(((budgets.length - over.length) / budgets.length) * 25);
    highlights.push(`${budgets.length - over.length} of ${budgets.length} budgets kept.`);
    over.forEach((b) =>
      suggestions.push(`${b.name} went over budget (${pct((b.spent / b.limit) * 100)} used).`),
    );
  }

  // Spread across categories (15)
  const top = categories[0];
  const share = top && expenses > 0 ? (top.amount / expenses) * 100 : 0;
  score += share <= 40 ? 15 : share <= 60 ? 8 : 3;
  if (share > 40) {
    suggestions.push(`${top.category} is ${pct(share)} of your spending — look for savings there.`);
  }

  score = Math.max(0, Math.min(100, score));
  const rating =
    score >= 80 ? 'Excellent' : score >= 60 ? 'Good' : score >= 40 ? 'Fair' : 'Needs attention';
  if (suggestions.length === 0) suggestions.push('Great month — keep it up.');
  return { score, rating, highlights, suggestions };
}
