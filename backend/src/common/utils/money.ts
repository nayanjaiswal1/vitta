/** An amount as people read it: currency symbol, Indian grouping for INR. */
export const formatMoney = (amount: number, currency: string): string =>
  new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount);

/** Totals never mix currencies: "₹1,200 + $50". */
export const formatTotals = (rows: { amount: number; currency: string }[]): string => {
  const totals = new Map<string, number>();
  for (const { amount, currency } of rows) {
    totals.set(currency, (totals.get(currency) ?? 0) + Number(amount));
  }
  return [...totals].map(([currency, total]) => formatMoney(total, currency)).join(' + ');
};
