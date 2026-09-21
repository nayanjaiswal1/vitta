import { api, ApiResponse } from './core';

export interface RecalibrationSuggestion {
  reason: string;
  confidence: number;
}

export interface MergeSuggestion extends RecalibrationSuggestion {
  primaryId: string;
  secondaryIds: string[];
}

export interface ReparentSuggestion extends RecalibrationSuggestion {
  categoryId: string;
  suggestedParentId: string | null;
}

export interface IconFixSuggestion extends RecalibrationSuggestion {
  categoryId: string;
  suggestedIcon: string;
}

export interface CategoryRecalibrationSuggestions {
  merges: MergeSuggestion[];
  reparents: ReparentSuggestion[];
  iconFixes: IconFixSuggestion[];
}

export type RecalibrationAction =
  | ({ type: 'merge' } & MergeSuggestion)
  | ({ type: 'reparent' } & ReparentSuggestion)
  | ({ type: 'iconFix' } & IconFixSuggestion);

export interface RecalibrationJobResult {
  id: string;
  status: string;
  progress: number | object;
  result: {
    applied: Array<{ type: string; summary: string }>;
    skipped: Array<{ type: string; reason: string }>;
  } | null;
  failedReason?: string;
}

export interface CategoryUsage {
  transactions: number;
  budgets: number;
  reminders: number;
  spendingLimits: number;
  children: number;
}

export const categoriesApi = {
  getAll: (): ApiResponse<any[]> => api.get('/categories'),
  getTree: (): ApiResponse<any[]> => api.get('/categories/tree'),
  getOne: (id: string): ApiResponse<any> => api.get(`/categories/${id}`),
  getUsage: (id: string): ApiResponse<CategoryUsage> => api.get(`/categories/${id}/usage`),
  create: (data: any): ApiResponse<any> => api.post('/categories', data),
  update: (id: string, data: any): ApiResponse<any> => api.patch(`/categories/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/categories/${id}`),
  reorder: (data: any): ApiResponse<void> => api.patch('/categories/reorder', data),
  merge: (
    primaryId: string,
    secondaryIds: string[],
  ): ApiResponse<{ success: boolean; message: string }> =>
    api.post('/categories/merge', { primaryId, secondaryIds }),
  analyzeRecalibration: (): ApiResponse<CategoryRecalibrationSuggestions> =>
    api.post('/categories/recalibrate/analyze'),
  applyRecalibration: (actions: RecalibrationAction[]): ApiResponse<{ jobId: string }> =>
    api.post('/categories/recalibrate/apply', { actions }),
  getRecalibrationJob: (jobId: string): ApiResponse<RecalibrationJobResult> =>
    api.get(`/categories/recalibrate/job/${jobId}`),
};

export const tagsApi = {
  getAll: (): ApiResponse<any[]> => api.get('/tags'),
  getOne: (id: string): ApiResponse<any> => api.get(`/tags/${id}`),
  create: (data: any): ApiResponse<any> => api.post('/tags', data),
  update: (id: string, data: any): ApiResponse<any> => api.patch(`/tags/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/tags/${id}`),
};
