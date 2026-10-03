import { endOfMonth, format } from 'date-fns';

export const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
export const toDate = (month: string) => new Date(`${month}-01T00:00:00`);

/** `/transactions` link limited to one `YYYY-MM` month, plus any extra filters. */
export const monthTransactionsUrl = (month: string, extra: Record<string, string> = {}) =>
  `/transactions?${new URLSearchParams({
    startDate: `${month}-01`,
    endDate: format(endOfMonth(toDate(month)), 'yyyy-MM-dd'),
    ...extra,
  })}`;
