/**
 * The last `months` calendar months, the current one included, as `YYYY-MM` keys (oldest first)
 * plus the day they start. Built from day 1: `setMonth(getMonth() - n)` on the 31st overflows
 * into the next month, which repeats one month and skips another.
 */
export function monthWindow(months: number, now = new Date()) {
  const count = Math.min(Math.max(Math.trunc(Number(months)) || 12, 1), 120);
  const first = now.getMonth() - count + 1;
  const keys = Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), first + i, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  return { months: count, keys, startDate: new Date(now.getFullYear(), first, 1), endDate: now };
}

/** A DATE column arrives as 'YYYY-MM-DD'; slicing it keeps the server timezone out. */
export const monthOf = (date: Date | string) => String(date).slice(0, 7);
