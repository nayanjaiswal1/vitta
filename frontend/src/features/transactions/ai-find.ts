import { accountsApi, aiApi, transactionsApi } from '@services/api';
import { extractArrayData } from '@/utils/response';

/** One edit prompt carries every row, so a run is capped; apply, then run again for the rest. */
export const FIND_LIMIT = 200;

const FILTER_KEYS = ['search', 'minAmount', 'maxAmount', 'startDate', 'endDate', 'type'] as const;

const findPrompt = (instruction: string, accountNames: string[]) =>
  `Turn this request about a user's transactions into a search filter. Today is ${new Date().toISOString().slice(0, 10)}.
Reply with ONLY a JSON object using any of these keys, omitting what the request doesn't pin down:
- search: text in the description/merchant (a single word or phrase)
- minAmount, maxAmount: numbers, ignoring sign ("all 2000" → both 2000)
- startDate, endDate: YYYY-MM-DD
- type: "expense" | "income" | "transfer"
- account: one of ${JSON.stringify(accountNames)}
Request: ${instruction}`;

/**
 * The AI turns the request into a filter (it never sees transactions), the server runs it.
 * A request that pins nothing down falls back to the most recent rows.
 */
export interface DateRange {
  from?: string;
  to?: string;
}

/** A date range the user typed wins over whatever dates the AI read from the request. */
const withRange = (filter: Record<string, unknown>, { from, to }: DateRange) => {
  if (from) filter.startDate = from;
  if (to) filter.endDate = to;
  return filter;
};

/** Every transaction in the range (newest first), capped at FIND_LIMIT. */
export async function findInRange(range: DateRange): Promise<any[]> {
  return extractArrayData(
    (await transactionsApi.getAll(withRange({ limit: FIND_LIMIT }, range))) as any,
  );
}

export async function findTransactions(instruction: string, range: DateRange = {}): Promise<any[]> {
  const accounts = extractArrayData<{ id: string; name: string }>(
    (await accountsApi.getAll()) as any,
  );
  const result: any = await aiApi.bulkEdit(
    findPrompt(
      instruction,
      accounts.map((a) => a.name),
    ),
  );
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(result?.reply ?? '{}');
  } catch {
    throw new Error('The AI could not turn that into a search. Try rewording it.');
  }
  const filter: Record<string, unknown> = { limit: FIND_LIMIT };
  for (const key of FILTER_KEYS) if (raw[key] != null && raw[key] !== '') filter[key] = raw[key];
  const account = accounts.find(
    (a) => a.name.toLowerCase() === String(raw.account ?? '').toLowerCase(),
  );
  if (account) filter.accountId = account.id;
  return extractArrayData((await transactionsApi.getAll(withRange(filter, range))) as any);
}
