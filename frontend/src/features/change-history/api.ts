import { api } from '@services/api';

// Mirrors backend/src/modules/change-history — a generic, revertible log of batch changes.

export interface ChangeSetSummary {
  id: string;
  /** Which feature made it, e.g. `statement_sync`. */
  source: string;
  label: string;
  summary: Record<string, number>;
  changeCount: number;
  createdAt: string;
  revertedAt: string | null;
}

export interface RevertResult {
  reverted: string[];
  /** What the reverted sets had done, added up. */
  summary: Record<string, number>;
  failures: { changeSetId: string; entity: string; id: string; message: string }[];
}

export const CHANGE_HISTORY_PAGE_SIZE = 50;

export const changeHistoryApi = {
  /** Newest first, one page (50) at a time; `offset` skips the ones already loaded. */
  list: (source?: string, offset = 0) =>
    api.get('/change-history', {
      params: { ...(source && { source }), offset },
    }) as Promise<ChangeSetSummary[]>,

  /** Back to the state before this change set; newer ones are undone too. */
  revert: (id: string) => api.post(`/change-history/${id}/revert`) as Promise<RevertResult>,
};
