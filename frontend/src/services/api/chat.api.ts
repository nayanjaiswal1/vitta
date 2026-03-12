import { api, ApiResponse } from './core';
import type { Suggestion } from '@/types';

export const chatApi = {
  // Conversation Management
  createConversation: (data?: {
    title?: string;
    metadata?: Record<string, any>;
  }): ApiResponse<any> => api.post('/chat/conversations', data || {}),
  getConversations: (params?: {
    limit?: number;
    offset?: number;
    includeArchived?: boolean;
  }): ApiResponse<any[]> => api.get('/chat/conversations', { params }),
  getConversation: (conversationId: string): ApiResponse<any> =>
    api.get(`/chat/conversations/${conversationId}`),
  updateConversation: (
    conversationId: string,
    data: { title?: string; isArchived?: boolean; metadata?: Record<string, any> },
  ): ApiResponse<any> => api.patch(`/chat/conversations/${conversationId}`, data),
  deleteConversation: (conversationId: string): ApiResponse<void> =>
    api.delete(`/chat/conversations/${conversationId}`),
  getConversationMessages: (
    conversationId: string,
    params?: { limit?: number; offset?: number },
  ): ApiResponse<any[]> => api.get(`/chat/conversations/${conversationId}/messages`, { params }),

  // Messaging
  sendMessage: (data: any): ApiResponse<any> => api.post('/chat/message', data),

  // Legacy endpoints (kept for compatibility)
  getHistory: (conversationId: string): ApiResponse<any[]> =>
    api.get(`/chat/conversations/${conversationId}/history`),
  clearHistory: (conversationId: string): ApiResponse<void> =>
    api.delete(`/chat/conversations/${conversationId}/clear`),

  executeCommand: (data: any): ApiResponse<any> => api.post('/chat/command', data),
  getSuggestions: (): ApiResponse<Suggestion[]> => api.get('/chat/suggestions'),
  uploadDocument: (
    file: File,
    conversationId?: string,
    accountId?: string,
    provider?: string,
  ): ApiResponse<any> => {
    const formData = new FormData();
    formData.append('file', file);
    if (conversationId) formData.append('conversationId', conversationId);
    if (accountId) formData.append('accountId', accountId);
    if (provider) formData.append('provider', provider);

    return api.post('/chat/upload-document', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  confirmDocument: (data: {
    requestId: string;
    responseId?: string;
    accountId: string;
    conversationId?: string;
    extractedData?: Record<string, any>;
  }): ApiResponse<any> => api.post('/chat/confirm-document', data),
};
