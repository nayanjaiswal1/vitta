import { api } from '@services/api';

export interface StatementTransaction {
  amount: number;
  date: string;
  description: string;
  referenceNumber?: string;
}

export interface StartReconciliationDto {
  accountId: string;
  startDate: string;
  endDate: string;
  statementBalance: number;
  notes?: string;
}

export interface UploadStatementDto {
  transactions: StatementTransaction[];
}

export interface MatchTransactionDto {
  reconciliationTransactionId: string;
  transactionId: string;
  isManual?: boolean;
  notes?: string;
}

export interface UnmatchTransactionDto {
  reconciliationTransactionId: string;
}

export interface AdjustmentDto {
  type: string;
  amount: number;
  reason: string;
}

export interface CompleteReconciliationDto {
  notes?: string;
  adjustments?: AdjustmentDto[];
}

export interface AdjustBalanceDto {
  amount: number;
  reason: string;
}

export const reconciliationApi = {
  startReconciliation: (data: StartReconciliationDto) => api.post('/reconciliations/start', data),

  uploadStatement: (reconciliationId: string, data: UploadStatementDto) =>
    api.post(`/reconciliations/${reconciliationId}/upload-statement`, data),

  getReconciliation: (reconciliationId: string) => api.get(`/reconciliations/${reconciliationId}`),

  matchTransaction: (reconciliationId: string, data: MatchTransactionDto) =>
    api.post(`/reconciliations/${reconciliationId}/match`, data),

  unmatchTransaction: (reconciliationId: string, data: UnmatchTransactionDto) =>
    api.post(`/reconciliations/${reconciliationId}/unmatch`, data),

  completeReconciliation: (reconciliationId: string, data: CompleteReconciliationDto) =>
    api.post(`/reconciliations/${reconciliationId}/complete`, data),

  cancelReconciliation: (reconciliationId: string) =>
    api.delete(`/reconciliations/${reconciliationId}/cancel`),

  getReconciliationHistory: (accountId: string) =>
    api.get(`/reconciliations/history/${accountId}`),

  adjustBalance: (reconciliationId: string, data: AdjustBalanceDto) =>
    api.post(`/reconciliations/${reconciliationId}/adjust-balance`, data),
};
