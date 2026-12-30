/**
 * Round trip for editing transactions with an external AI (ChatGPT, Claude, …):
 * `buildAiBulkPrompt` turns the chosen transactions into a compact table keyed by short
 * refs (1, 2, 3 — not uuids, which cost ~20 tokens each), and `parseAiBulkResponse` reads
 * the AI's reply back into per-transaction patches + deletes keyed by the real ids.
 */

// `description` is the bank's / receipt's own text and is never edited (statement matching and
// duplicate checks rely on it); a readable name goes in `name` instead.
export const AI_EDITABLE_FIELDS = [
  'name',
  'merchantName',
  'category',
  'notes',
  'date',
  'amount',
  'type',
  'account',
  'toAccount',
] as const;
export type EditableField = (typeof AI_EDITABLE_FIELDS)[number];

/** How each field is named in the review list. */
export const FIELD_LABELS: Record<EditableField, string> = {
  name: 'Name',
  merchantName: 'Merchant',
  category: 'Category',
  notes: 'Notes',
  date: 'Date',
  amount: 'Amount',
  type: 'Type',
  account: 'Account',
  toAccount: 'To account',
};

export interface AiBulkSource {
  id: string;
  version?: number;
  date: string;
  type: string;
  amount: number | string;
  description?: string | null;
  name?: string | null;
  merchantName?: string | null;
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

/** Account types the AI may propose for a new account (same list as statement sync). */
export const AI_NEW_ACCOUNT_TYPES = [
  'bank',
  'card',
  'wallet',
  'cash',
  'investment',
  'loan',
  'other',
];

export interface AiNewAccount {
  name: string;
  type: string;
}

/** A category the AI wants that doesn't exist yet; always created under a parent. */
export interface AiNewCategory {
  name: string;
  /** Parent category name (an existing one, or created top-level first). */
  parent: string;
}

/** A transaction the AI says is shared with / owed by people (a one-to-one or a group). */
export interface AiSplit {
  source: AiBulkSource;
  /** People's names (not "me"). */
  with: string[];
  /** Group name; omitted → the one-to-one with that person. */
  group?: string;
  /** My part of an expense; omitted → equal split, 0 → I lent all of it. */
  myShare?: number;
}

/** Something a person paid for me (no bank row of mine), added to our one-to-one or group. */
export interface AiTheyPaid {
  paidBy: string;
  group?: string;
  name: string;
  amount: number;
  date: string;
  /** My part; omitted → all of it. */
  myShare?: number;
}

export interface AiBulkPlan {
  updates: AiBulkChange[];
  deletes: AiBulkSource[];
  /** What the AI wasn't sure about — answered by the user, then the AI is run again. */
  questions: string[];
  /** Accounts the changes need that don't exist yet; created on apply. */
  newAccounts: AiNewAccount[];
  /** Parents for categories used in `updates` that don't exist yet. */
  newCategories: AiNewCategory[];
  /** Transactions to split with / lend to people; their group is reused or created on apply. */
  splits: AiSplit[];
  /** Expenses people paid for me; their group is reused or created on apply. */
  theyPaid: AiTheyPaid[];
  /** Refs the AI returned that don't exist in the exported set. */
  unknownRefs: number[];
}

/** The transaction's current value for an AI-editable field, as text (for diffing). */
export function currentValue(source: AiBulkSource, field: EditableField): string {
  const value = {
    name: source.name,
    merchantName: source.merchantName,
    category: source.categoryName,
    notes: source.notes,
    date: String(source.date).slice(0, 10),
    amount: source.amount,
    type: source.type,
    account: source.account,
    toAccount: source.toAccount,
  }[field];
  return value === null || value === undefined ? '' : String(value);
}

function sameValue(source: AiBulkSource, field: EditableField, next: unknown): boolean {
  const current = currentValue(source, field);
  if (field === 'amount') return Number(current) === Number(next);
  return current.trim().toLowerCase() === String(next).trim().toLowerCase();
}

function cell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""').replace(/\n/g, ' ')}"` : text;
}

export function buildAiBulkPrompt(
  transactions: AiBulkSource[],
  categoryNames: string[],
  instruction: string,
  {
    accounts = [],
    groups = [],
    topCategories = [],
    moneyRules = '',
    myName = '',
    answered,
  }: {
    accounts?: { name: string; type?: string; currency?: string }[];
    /** Existing people (one-to-ones) and groups. */
    groups?: { name: string; type?: string }[];
    /** Existing top-level category names: the parents a new category may go under. */
    topCategories?: string[];
    /** Transfer/refund/fee rules, from the server (backend money-rules.ts). */
    moneyRules?: string;
    /** The user's own name, so a payment to themselves reads as a transfer. */
    myName?: string;
    /** The AI's questions from the previous run and the user's answers to them. */
    answered?: { questions: string[]; answers: string };
  } = {},
): string {
  const rows = transactions.map((t, i) =>
    [
      i + 1,
      String(t.date).slice(0, 10),
      t.type,
      t.amount,
      t.description,
      t.name,
      t.merchantName,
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
    `Task: ${instruction.trim() || 'Fix categories, give each a readable name, and flag obvious duplicates for deletion.'}`,
    '',
    ...(myName.trim() ? [`I am: ${myName.trim()}`] : []),
    `Existing categories (prefer these): ${categoryNames.join(', ')}`,
    ...(topCategories.length
      ? [`Top-level categories (parents for a new category): ${topCategories.join(', ')}`]
      : []),
    ...(accounts.length
      ? [
          `My accounts: ${accounts
            .map((a) => {
              const info = [a.type, a.currency].filter(Boolean).join(', ');
              return info ? `${a.name} (${info})` : a.name;
            })
            .join(', ')}`,
        ]
      : []),
    ...(groups.length
      ? [
          `My people & groups: ${groups.map((g) => (g.type === 'one_to_one' ? `${g.name} (person)` : g.name)).join(', ')}`,
        ]
      : []),
    '',
    `tx[${rows.length}]{ref,date,type,amount,description,name,merchantName,category,notes,account,toAccount}:`,
    ...rows,
    '',
    ...(answered
      ? [
          'You asked me:',
          ...answered.questions.map((q) => `- ${q}`),
          `My answers: ${answered.answers.trim()}`,
          '',
        ]
      : []),
    'If we are chatting, ask me your questions first and wait for my answers; then reply with ONLY this JSON, no prose, no code fence:',
    '{"update":[{"ref":1,"category":"Groceries"}],"delete":[4],"split":[{"ref":6,"with":["Rahul"],"myShare":0},{"ref":7,"with":["Rahul","Amit"],"group":"Goa Trip"},{"ref":8,"with":["Anjali"]}],"theyPaid":[{"paidBy":"Deepesh","name":"Inverter","amount":24710,"date":"2026-08-15"}],"newAccounts":[{"name":"Zerodha","type":"investment"}],"newCategories":[{"name":"Vet","parent":"Pets"}],"questions":["Is ref 3 (ACH ZERODHA 5000) an investment? You have no Zerodha account — create it?"]}',
    `newCategories: for every category you use that is not in my list, give its parent — an existing top-level category, or a new top-level name; a category never stands alone. newAccounts: only accounts that don't exist yet but a change needs (type: ${AI_NEW_ACCOUNT_TYPES.join(', ')}); use the same name in account/toAccount, and in the same reply include the updates that move transactions onto it (they are applied after the account is created). questions: what you are unsure about — leave out only the transactions a question is about, until I answer; return every other change now. split: a transaction with people — with = their names, group = the group name (omit for a one-to-one with one person; a new name creates it), myShare = my part of an expense (omit = equal split, 0 = I lent it all); money received from a person and a "settlement" need no myShare, but every one of them MUST have a split entry with that person's name (same ref) — otherwise it is not recorded in their group; if you cannot tell who the person is, ask in questions instead of guessing. theyPaid: something a person paid for me with no bank row of mine (paidBy = their name, group as in split, myShare = my part, omit = all of it). Omit empty lists.`,
    `Rules: list only transactions that change, and only the fields that change. Fields: ${AI_EDITABLE_FIELDS.join(', ')}. description is the bank's own text: never change it — put a short readable name (max 8 words, no store numbers or UPI ids) in name. date is YYYY-MM-DD, type is income, expense, transfer or settlement, amount is a positive number except for refunds and money received in a settlement. account/toAccount: EXACTLY one of my account names (for a transfer, from = account and to = toAccount). merchantName: who was paid (or who paid) — the shop or brand, e.g. "Swiggy", "Sharma Medical"; set it when the description names one, never for a transfer or a payment to a person. Use "delete" only for transactions that should be removed.`,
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
      const next = entry[field];
      // AIs often echo unchanged fields back; only keep real changes.
      if (next !== undefined && next !== null && !sameValue(source, field, next)) {
        fields[field] = next;
      }
    }
    if (Object.keys(fields).length > 0) {
      updates.push({ id: source.id, version: source.version, source, fields });
    }
  }

  const deletes = (Array.isArray(parsed.delete) ? parsed.delete : [])
    .map(byRef)
    .filter((s: AiBulkSource | undefined): s is AiBulkSource => Boolean(s));

  const questions = (Array.isArray(parsed.questions) ? parsed.questions : [])
    .map((q: unknown) => String(q).trim())
    .filter(Boolean);

  const newAccounts: AiNewAccount[] = [];
  for (const entry of Array.isArray(parsed.newAccounts) ? parsed.newAccounts : []) {
    const name = String(entry?.name ?? '').trim();
    const type = String(entry?.type ?? '').toLowerCase();
    if (name && !newAccounts.some((a) => a.name.toLowerCase() === name.toLowerCase())) {
      newAccounts.push({ name, type: AI_NEW_ACCOUNT_TYPES.includes(type) ? type : 'other' });
    }
  }

  const newCategories: AiNewCategory[] = [];
  for (const entry of Array.isArray(parsed.newCategories) ? parsed.newCategories : []) {
    const name = String(entry?.name ?? '').trim();
    const parent = String(entry?.parent ?? '').trim();
    if (name && !newCategories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      newCategories.push({ name, parent });
    }
  }

  // Number('') and Number(null) are 0, which would read as "my share is nothing".
  const toShare = (value: unknown) => {
    const share = value === null || String(value ?? '').trim() === '' ? NaN : Number(value);
    return Number.isFinite(share) ? share : undefined;
  };

  const splits: AiSplit[] = [];
  for (const entry of Array.isArray(parsed.split) ? parsed.split : []) {
    const source = byRef(entry?.ref);
    const people = (Array.isArray(entry?.with) ? entry.with : [entry?.with])
      .map((name: unknown) => String(name ?? '').trim())
      .filter(Boolean);
    if (!source || people.length === 0) continue;
    splits.push({
      source,
      with: people,
      group: entry.group ? String(entry.group).trim() : undefined,
      myShare: toShare(entry.myShare),
    });
  }

  const theyPaid: AiTheyPaid[] = [];
  for (const entry of Array.isArray(parsed.theyPaid) ? parsed.theyPaid : []) {
    const paidBy = String(entry?.paidBy ?? '').trim();
    const amount = Number(entry?.amount);
    if (!paidBy || !(amount > 0) || !entry?.date) continue;
    theyPaid.push({
      paidBy,
      group: entry.group ? String(entry.group).trim() : undefined,
      name: String(entry.name ?? '').trim() || 'Paid for me',
      amount,
      date: String(entry.date).slice(0, 10),
      myShare: toShare(entry.myShare),
    });
  }

  // A transaction both updated and deleted: the delete wins.
  const deleteIds = new Set(deletes.map((d: AiBulkSource) => d.id));
  return {
    updates: updates.filter((u) => !deleteIds.has(u.id)),
    deletes,
    questions,
    newAccounts,
    newCategories,
    splits: splits.filter((s) => !deleteIds.has(s.source.id)),
    theyPaid,
    unknownRefs,
  };
}
