import { api } from '@services/api';

// Mirrors backend/src/modules/statement-sync — the file format itself lives only there.

export type StatementTxType = 'income' | 'expense';

export interface StatementTx {
  row: number;
  date: string;
  description: string;
  amount: number;
  type: StatementTxType;
  referenceNumber?: string;
}

export interface AppTx {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: StatementTxType | 'transfer';
  referenceNumber: string | null;
}

export interface PreviewStatement {
  source: { name?: string; accountNumberLast4?: string; bankName?: string };
  account: { id: string; name: string; type: string; currency: string } | null;
  matchReason: string | null;
  errors: { row: number; message: string }[];
  lines: { tx: StatementTx; match: AppTx | null }[];
  onlyInApp: AppTx[];
}

export interface SyncPreview {
  fileName: string;
  statements: PreviewStatement[];
  accounts: { id: string; name: string; type: string }[];
}

export interface ApplyPayload {
  creates: {
    accountId: string;
    date: string;
    description: string;
    amount: number;
    type: StatementTxType;
    referenceNumber?: string;
  }[];
  updates: { transactionId: string; date?: string; amount?: number; type?: StatementTxType }[];
  deletes: string[];
  reconciledAccountIds: string[];
}

export interface ApplyResult {
  created: number;
  updated: number;
  deleted: number;
  failures: { kind: 'create' | 'update' | 'delete'; id: string; message: string }[];
}

export const statementSyncApi = {
  getKit: () =>
    api.get('/statement-sync/kit') as Promise<{ prompt: string; jsonTemplate: unknown }>,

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

  apply: (payload: ApplyPayload) =>
    api.post('/statement-sync/apply', payload) as Promise<ApplyResult>,
};
