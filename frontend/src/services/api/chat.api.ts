import { api, ApiResponse } from './core';

/** Matches ChatService.getSuggestions in the backend. */
export interface ChatCommandSuggestion {
  text: string;
  command: string;
}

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
  getSuggestions: (): ApiResponse<ChatCommandSuggestion[]> => api.get('/chat/suggestions'),
};
