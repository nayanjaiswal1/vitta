/**
 * How report figures are labelled and formatted, shared by the in-app viewer and the
 * PDF/Excel exports so a number reads the same everywhere.
 */

export type ReportValueKind = 'count' | 'percent' | 'money' | 'date' | 'month' | 'text';

const COUNT_KEY = /count|entries|groups|holdings|over$|score|transactions$/i;
const PERCENT_KEY = /percent|percentage|rate|margin|change/i;

/** "netSavings" → "Net savings" */
export function humanizeKey(key: string): string {
  const words = key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function reportValueKind(key: string, value: unknown): ReportValueKind {
  if (typeof value === 'number') {
    if (PERCENT_KEY.test(key)) return 'percent';
    if (COUNT_KEY.test(key)) return 'count';
    return 'money';
  }
  if (typeof value === 'string' && /^\d{4}-\d{2}$/.test(value)) return 'month';
  if (
    value instanceof Date ||
    key === 'date' ||
    (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value))
  ) {
    return 'date';
  }
  return 'text';
}

const DATE_OPTS: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };

export function formatReportValue(
  key: string,
  value: unknown,
  formatMoney: (n: number) => string,
  locale?: string,
): string {
  if (value === null || value === undefined || value === '') return '—';
  switch (reportValueKind(key, value)) {
    case 'percent':
      return `${(value as number).toFixed(1)}%`;
    case 'count':
      return Math.round(value as number).toLocaleString(locale);
    case 'money':
      return formatMoney(value as number);
    case 'date':
      return new Date(value as string).toLocaleDateString(locale, DATE_OPTS);
    case 'month':
      return new Date(`${value}-01T00:00:00`).toLocaleDateString(locale, {
        month: 'short',
        year: 'numeric',
      });
    default: {
      const text = String(value).replace(/_/g, ' ');
      return text.charAt(0).toUpperCase() + text.slice(1);
    }
  }
}

/** Columns that read best side by side (current vs comparison). */
const PAIRED_SERIES: [string, string][] = [
  ['income', 'expenses'],
  ['thisYear', 'lastYear'],
  ['limit', 'spent'],
  ['investedAmount', 'currentValue'],
];

const MAX_BARS = 8;
const MAX_PERIODS = 12;

export interface ReportChart {
  /** Row key holding each bar's label. */
  label: string;
  /** One or two money columns. */
  series: string[];
  /** Ranked bars (largest first) vs periods kept in their own order. */
  ranked: boolean;
  rows: Record<string, unknown>[];
}

/**
 * The chart that best shows a report's rows: paired columns (income vs expenses, budget vs
 * spent…) side by side, otherwise the largest amounts ranked. Transaction lists (rows with a
 * date) get no chart — one bar per transaction is noise.
 */
export function pickReportChart(rows: Record<string, unknown>[]): ReportChart | null {
  const first = rows[0];
  if (!first || 'date' in first) return null;
  const keys = Object.keys(first).filter((k) => k !== 'id' && k !== 'section');
  const label = keys.find((k) => ['text', 'month'].includes(reportValueKind(k, first[k])));
  if (!label) return null;

  const pair = PAIRED_SERIES.find(
    ([a, b]) => typeof first[a] === 'number' && typeof first[b] === 'number',
  );
  if (pair) {
    return { label, series: pair, ranked: false, rows: rows.slice(-MAX_PERIODS) };
  }
  const value = keys.find((k) => reportValueKind(k, first[k]) === 'money');
  if (!value) return null;
  const ranked = rows
    .filter((r) => typeof r[value] === 'number' && r[value] !== 0)
    .sort((a, b) => Math.abs(b[value] as number) - Math.abs(a[value] as number))
    .slice(0, MAX_BARS);
  return ranked.length > 1 ? { label, series: [value], ranked: true, rows: ranked } : null;
}
