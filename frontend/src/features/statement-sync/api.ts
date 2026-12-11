import { api } from '@services/api';

// Mirrors backend/src/modules/statement-sync — the file format itself lives only there.

export function errorMessage(error: unknown, fallback: string): string {
  const message = (error as any)?.response?.data?.message;
  return typeof message === 'string' ? message : fallback;
}

export type StatementTxType = 'income' | 'expense';

export interface StatementTx {
  row: number;
  date: string;
  time?: string;
  description: string;
  amount: number;
  type: StatementTxType;
  referenceNumber?: string;
  /** Category name the AI chose from the user's list; matched by name in the review. */
  category?: string;
  /** The user's category the server matched the path to, if any. */
  categoryId?: string;
  /** The individual on the other side of a person-to-person payment, as the AI named them. */
  counterparty?: string;
  /** lent / borrowed / repaid_to_me / repaid_by_me / gift_or_expense / unknown. */
  kind?: string;
  notes?: string;
  /** Invoice items; saved as the transaction's line items (never as notes). */
  items?: StatementItem[];
  /** The shop/app paid, as the AI named it; saved as the merchant. */
  merchant?: string;
  /** Where it was bought (store branch, area, city). */
  location?: string;
}

/** One invoice line; the server matches `category` to the user's categories by name. */
export interface StatementItem {
  description: string;
  amount: number;
  quantity?: number;
  category?: string;
  /** Stable product name; groups the same item across shops on the Purchases page. */
  product?: string;
  /** Pack size, e.g. "1 L". */
  unit?: string;
  /** lucide icon name. */
  icon?: string;
  /** regular = bought again and again, once = one-off, charge = tax/fee. */
  repeat?: 'regular' | 'once' | 'charge';
}

export const NEW_ACCOUNT_TYPES = ['bank', 'card', 'wallet', 'loan', 'investment', 'other'] as const;
export type NewAccountType = (typeof NEW_ACCOUNT_TYPES)[number];

/** The account as the file describes it; the hints are used when creating it as a new account. */
export interface SourceAccount {
  name?: string;
  accountNumberLast4?: string;
  bankName?: string;
  type?: NewAccountType;
  currency?: string;
  openingBalance?: number;
}

/** An app transaction as this statement's account sees it: direction + positive amount. */
export interface AppTx {
  id: string;
  date: string;
  time?: string | null;
  description: string;
  amount: number;
  type: StatementTxType;
  kind?: 'transfer' | 'refund';
  /** For a transfer: the account on the other side. */
  counterAccountId?: string;
  referenceNumber: string | null;
  /** Already itemised, so the file's invoice items won't be added. */
  hasItems?: boolean;
}

/** The server's guess that a statement line is one side of a transfer with another account. */
export interface TransferSuggestion {
  accountId: string;
  accountName: string;
  /** The other side is already in the app as a plain expense/income; applying converts it. */
  existingTransactionId?: string;
  existingDescription?: string;
  /** The other side is a line of another statement in this file. */
  pair?: { statement: number; row: number };
}

/** The line's twin, recorded on another account: applying can move it here. */
export interface ElsewhereSuggestion {
  transactionId: string;
  accountId: string;
  accountName: string;
  description: string;
  date: string;
}

export interface PreviewStatement {
  source: SourceAccount;
  account: { id: string; name: string; type: string; currency: string } | null;
  matchReason: string | null;
  errors: { row: number; message: string }[];
  /**
   * The statement's balance at the end of `date`; `app` is what the app shows for that day
   * (null for an account that doesn't exist yet). Applying sets the account to match.
   */
  balance?: { date: string; amount: number; app: number | null };
  lines: {
    tx: StatementTx;
    match: AppTx | null;
    transfer?: TransferSuggestion;
    elsewhere?: ElsewhereSuggestion;
    /** Money in on a card that isn't the bill payment: saved as a refund. */
    refund?: boolean;
    /** A card bill paid from this account, card unknown: pick it in the transfer menu. */
    billPayment?: boolean;
  }[];
  onlyInApp: AppTx[];
}

export interface SyncPreview {
  fileName: string;
  statements: PreviewStatement[];
  accounts: { id: string; name: string; type: string }[];
}

export interface NewAccountPayload {
  /** `new:<statement index>`; creates for this account refer to it by this key. */
  key: string;
  name: string;
  type: NewAccountType;
  currency?: string;
  bankName?: string;
  accountNumberLast4?: string;
  openingBalance?: number;
}

export interface ApplyPayload {
  /** Shown in the upload history. */
  label?: string;
  newAccounts: NewAccountPayload[];
  creates: {
    /** An existing account, or `newAccountKey` for one created in the same apply. */
    accountId?: string;
    newAccountKey?: string;
    date: string;
    time?: string;
    description: string;
    amount: number;
    type: StatementTxType;
    referenceNumber?: string;
    notes?: string;
    /** One of the user's categories, picked in review or suggested by AI. */
    categoryId?: string;
    /** The AI's category path when none of the user's categories matched; created on apply. */
    categoryName?: string;
    /** A person with no ledger yet; their one-to-one ledger is created on apply. */
    personName?: string;
    items?: StatementItem[];
    merchant?: string;
    location?: string;
    /** Save as a transfer with this account instead of an expense/income. */
    transferAccountId?: string;
    transferNewAccountKey?: string;
    existingTransactionId?: string;
    /** Money paid to / received from the person of this one-to-one ledger: a settlement. */
    personGroupId?: string;
    /** Move this transaction here (it was recorded on another account) instead of adding. */
    moveTransactionId?: string;
  }[];
  updates: {
    transactionId: string;
    date?: string;
    amount?: number;
    type?: StatementTxType;
    /** Itemise a transaction that has no line items yet. */
    items?: StatementItem[];
  }[];
  deletes: string[];
  /** Statement balances on a date; the account's balance is set to match (later rows on top). */
  balances: { accountId?: string; newAccountKey?: string; date: string; amount: number }[];
  /** App transactions the statement confirms as they are; marked "verified by statement". */
  verifiedIds: string[];
  reconciledAccountIds: string[];
}

export interface ApplyResult {
  created: number;
  updated: number;
  deleted: number;
  accountsCreated: number;
  /** New-account key (`new:<statement index>`) → the id of the account created for it. */
  newAccountIds: Record<string, string>;
  failures: {
    kind: 'account' | 'create' | 'update' | 'delete' | 'balance';
    id: string;
    message: string;
  }[];
  /** The upload's entry in the change history, for undo; null when nothing changed. */
  changeSetId: string | null;
}

/** A statement as the server stores an extraction: the JSON file format (plus parse errors). */
export interface ExtractedStatement {
  account: SourceAccount & { closingBalance?: number; closingDate?: string };
  transactions: StatementTx[];
  errors?: { row: number; message: string }[];
}

/** One file read by "Upload files" (history row). */
export interface DocumentUpload {
  id: string;
  fileName: string;
  sizeBytes: number;
  status: 'done' | 'needs_password' | 'failed';
  error: string | null;
  statements: ExtractedStatement[];
  createdAt: string;
  /** This exact file was read before; its earlier extraction was reused. */
  cached?: boolean;
}

export const statementSyncApi = {
  getKit: () =>
    api.get('/statement-sync/kit') as Promise<{
      prompt: string;
      jsonTemplate: unknown;
      /** Transfer/refund/fee rules for any AI that edits transactions (backend money-rules.ts). */
      moneyRules: string;
    }>,

  downloadExcelTemplate: () =>
    api.get('/statement-sync/template.xlsx', { responseType: 'blob' }) as Promise<Blob>,

  /** `accountOverrides` maps statement index → account id, for statements the user re-assigned. */
  preview: (file: File, accountOverrides: Record<number, string>) => {
    const form = new FormData();
    form.append('file', file);
    form.append('accountOverrides', JSON.stringify(accountOverrides));
    return api.post('/statement-sync/preview', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }) as Promise<SyncPreview>;
  },

  listUploads: () => api.get('/statement-sync/uploads') as Promise<DocumentUpload[]>,

  /** Reads one file; `passwords` are tried on a locked PDF (never stored). */
  extractUpload: (file: File, passwords: string[], reread = false) => {
    const form = new FormData();
    form.append('file', file);
    form.append('passwords', JSON.stringify(passwords));
    form.append('reread', String(reread));
    return api.post('/statement-sync/uploads', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }) as Promise<DocumentUpload>;
  },

  removeUpload: (id: string) => api.delete(`/statement-sync/uploads/${id}`),

  /** Queues the apply as a background job; poll `applyStatus` for its progress and result. */
  apply: (payload: ApplyPayload) =>
    api.post('/statement-sync/apply', payload) as Promise<{ jobId: string }>,

  applyStatus: (jobId: string) =>
    api.get(`/statement-sync/apply/${jobId}`) as Promise<{
      status: string;
      progress: number;
      result: ApplyResult | null;
      failedReason: string | null;
    }>,
};

const POLL_MS = 1000;

/** Queues the apply and waits for its job, reporting 0–100 progress along the way. */
export async function applyInBackground(
  payload: ApplyPayload,
  onProgress: (percent: number) => void,
): Promise<ApplyResult> {
  const { jobId } = await statementSyncApi.apply(payload);
  for (;;) {
    const job = await statementSyncApi.applyStatus(jobId);
    if (job.status === 'completed' && job.result) return job.result;
    if (job.status === 'failed') throw new Error(job.failedReason || 'Could not apply the changes');
    onProgress(Number(job.progress) || 0);
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
}
