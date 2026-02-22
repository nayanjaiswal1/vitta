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
  startReconciliation: (data: StartReconciliationDto): Promise<any> =>
    api.post('/reconciliations/start', data) as Promise<any>,

  uploadStatement: (reconciliationId: string, data: UploadStatementDto): Promise<any> =>
    api.post(`/reconciliations/${reconciliationId}/upload-statement`, data) as Promise<any>,

  getReconciliation: (reconciliationId: string): Promise<any> =>
    api.get(`/reconciliations/${reconciliationId}`) as Promise<any>,

  matchTransaction: (reconciliationId: string, data: MatchTransactionDto): Promise<any> =>
    api.post(`/reconciliations/${reconciliationId}/match`, data) as Promise<any>,

  unmatchTransaction: (reconciliationId: string, data: UnmatchTransactionDto): Promise<any> =>
    api.post(`/reconciliations/${reconciliationId}/unmatch`, data) as Promise<any>,

  completeReconciliation: (
    reconciliationId: string,
    data: CompleteReconciliationDto,
  ): Promise<any> =>
    api.post(`/reconciliations/${reconciliationId}/complete`, data) as Promise<any>,

  cancelReconciliation: (reconciliationId: string): Promise<any> =>
    api.delete(`/reconciliations/${reconciliationId}/cancel`) as Promise<any>,

  getReconciliationHistory: (accountId: string): Promise<any[]> =>
    api.get(`/reconciliations/history/${accountId}`) as Promise<any[]>,

  adjustBalance: (reconciliationId: string, data: AdjustBalanceDto): Promise<any> =>
    api.post(`/reconciliations/${reconciliationId}/adjust-balance`, data) as Promise<any>,
};
