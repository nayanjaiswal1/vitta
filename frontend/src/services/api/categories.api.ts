import { api, ApiResponse } from './core';

export const categoriesApi = {
  getAll: (): ApiResponse<any[]> => api.get('/categories'),
  getTree: (): ApiResponse<any[]> => api.get('/categories/tree'),
  getOne: (id: string): ApiResponse<any> => api.get(`/categories/${id}`),
  create: (data: any): ApiResponse<any> => api.post('/categories', data),
  update: (id: string, data: any): ApiResponse<any> => api.patch(`/categories/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/categories/${id}`),
  reorder: (data: any): ApiResponse<void> => api.patch('/categories/reorder', data),
};

export const tagsApi = {
  getAll: (): ApiResponse<any[]> => api.get('/tags'),
  getOne: (id: string): ApiResponse<any> => api.get(`/tags/${id}`),
  create: (data: any): ApiResponse<any> => api.post('/tags', data),
  update: (id: string, data: any): ApiResponse<any> => api.patch(`/tags/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/tags/${id}`),
};
