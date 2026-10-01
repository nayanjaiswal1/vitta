/**
 * Round trip for editing transactions with an external AI (ChatGPT, Claude, …):
 * `buildAiBulkPrompt` turns the chosen transactions into a compact table keyed by short
 * refs (1, 2, 3 — not uuids, which cost ~20 tokens each), and `parseAiBulkResponse` reads
 * the AI's reply back into per-transaction patches + deletes keyed by the real ids.
 */

export const AI_EDITABLE_FIELDS = [
  'description',
  'category',
  'notes',
  'date',
  'amount',
  'type',
  'account',
  'toAccount',
] as const;
type EditableField = (typeof AI_EDITABLE_FIELDS)[number];

export interface AiBulkSource {
  id: string;
  version?: number;
  date: string;
  type: string;
  amount: number | string;
  description?: string | null;
  notes?: string | null;
  categoryName?: string | null;
  /** Account name; for a transfer, the account the money left. */
  account?: string | null;
  /** For a transfer: the account the money went to. */
  toAccount?: string | null;
}

export interface AiBulkChange {
  id: string;
  version?: number;
  source: AiBulkSource;
  fields: Partial<Record<EditableField, string | number>>;
}

export interface AiBulkPlan {
  updates: AiBulkChange[];
  deletes: AiBulkSource[];
  /** Refs the AI returned that don't exist in the exported set. */
  unknownRefs: number[];
}

function cell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""').replace(/\n/g, ' ')}"` : text;
}

export function buildAiBulkPrompt(
  transactions: AiBulkSource[],
  categoryNames: string[],
  instruction: string,
  accounts: { name: string; type?: string }[] = [],
  /** Transfer/refund/fee rules, from the server (backend money-rules.ts). */
  moneyRules = '',
): string {
  const rows = transactions.map((t, i) =>
    [
      i + 1,
      String(t.date).slice(0, 10),
      t.type,
      t.amount,
      t.description,
      t.categoryName,
      t.notes,
      t.account,
      t.toAccount,
    ]
      .map(cell)
      .join(','),
  );

  return [
    'Edit my transactions.',
    `Task: ${instruction.trim() || 'Fix categories, clean up descriptions, and flag obvious duplicates for deletion.'}`,
    '',
    `Existing categories (prefer these; a new name is created automatically): ${categoryNames.join(', ')}`,
    ...(accounts.length
      ? [
          `My accounts: ${accounts.map((a) => (a.type ? `${a.name} (${a.type})` : a.name)).join(', ')}`,
        ]
      : []),
    '',
    `tx[${rows.length}]{ref,date,type,amount,description,category,notes,account,toAccount}:`,
    ...rows,
    '',
    'Reply with ONLY this JSON, no prose, no code fence:',
    '{"update":[{"ref":1,"category":"Groceries"}],"delete":[4]}',
    `Rules: list only transactions that change, and only the fields that change. Fields: ${AI_EDITABLE_FIELDS.join(', ')}. date is YYYY-MM-DD, type is income, expense or transfer, amount is a positive number except for refunds. account/toAccount: EXACTLY one of my account names (for a transfer, from = account and to = toAccount). Use "delete" only for transactions that should be removed.`,
    ...(moneyRules ? ['How money moves:', moneyRules] : []),
  ].join('\n');
}

export function parseAiBulkResponse(text: string, transactions: AiBulkSource[]): AiBulkPlan {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('No JSON object found in the AI reply');
  const parsed = JSON.parse(text.slice(start, end + 1));

  const unknownRefs: number[] = [];
  const byRef = (ref: unknown): AiBulkSource | undefined => {
    const source = transactions[Number(ref) - 1];
    if (!source) unknownRefs.push(Number(ref));
    return source;
  };

  const updates: AiBulkChange[] = [];
  for (const entry of Array.isArray(parsed.update) ? parsed.update : []) {
    const source = byRef(entry?.ref);
    if (!source) continue;
    const fields: AiBulkChange['fields'] = {};
    for (const field of AI_EDITABLE_FIELDS) {
      if (entry[field] !== undefined && entry[field] !== null) fields[field] = entry[field];
    }
    if (Object.keys(fields).length > 0) {
      updates.push({ id: source.id, version: source.version, source, fields });
    }
  }

  const deletes = (Array.isArray(parsed.delete) ? parsed.delete : [])
    .map(byRef)
    .filter((s: AiBulkSource | undefined): s is AiBulkSource => Boolean(s));

  // A transaction both updated and deleted: the delete wins.
  const deleteIds = new Set(deletes.map((d: AiBulkSource) => d.id));
  return { updates: updates.filter((u) => !deleteIds.has(u.id)), deletes, unknownRefs };
}
