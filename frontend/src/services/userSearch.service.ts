import api from './api';

export interface UserSearchResult {
  status:
    | 'EXISTING_FRIEND'
    | 'USER_EXISTS_NOT_FRIEND'
    | 'USER_NOT_FOUND_INVITED'
    | 'USER_INACTIVE';
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    photo?: string;
    isVerified: boolean;
  };
  connection?: {
    id: string;
    type: string;
    status: string;
    since: Date;
  };
  canAddDirectly: boolean;
  requiresInvitation?: boolean;
  canAddAsPlaceholder?: boolean;
  sharedHistory?: {
    totalExpenses: number;
    totalAmount: number;
    lastExpense?: Date;
  };
}

export interface Connection {
  id: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    photo?: string;
  };
  connectionType: string;
  status: string;
  since: Date;
}

export interface ConnectionRequest {
  id: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    photo?: string;
  };
  message?: string;
  type: string;
  createdAt: Date;
}

export interface InvitationData {
  email: string;
  phone?: string;
  invitedName?: string;
  type: 'lend_borrow' | 'group_expense' | 'app_invite';
  metadata?: any;
  message?: string;
}

export interface Invitation {
  id: string;
  email: string;
  status: 'pending' | 'accepted' | 'expired' | 'cancelled';
  type: string;
  expiresAt: Date;
  createdAt: Date;
}

export const userSearchService = {
  /**
   * Search for users by email, phone, or name
   */
  search: async (
    searchTerm: string,
    searchType: 'email' | 'phone' | 'name' = 'email'
  ): Promise<UserSearchResult[]> => {
    const response = await api.post<{ results: UserSearchResult[] }>('/users/search', {
      searchTerm,
      searchType,
    });
    return response.data.results;
  },

  /**
   * Get all user connections (friends)
   */
  getConnections: async (): Promise<Connection[]> => {
    const response = await api.get<{ connections: Connection[] }>('/users/connections');
    return response.data.connections;
  },

  /**
   * Get incoming connection requests
   */
  getConnectionRequests: async (): Promise<ConnectionRequest[]> => {
    const response = await api.get<{ requests: ConnectionRequest[] }>(
      '/users/connections/requests'
    );
    return response.data.requests;
  },

  /**
   * Get sent connection requests
   */
  getSentRequests: async (): Promise<ConnectionRequest[]> => {
    const response = await api.get<{ requests: ConnectionRequest[] }>(
      '/users/connections/sent'
    );
    return response.data.requests;
  },

  /**
   * Send a connection request to another user
   */
  createConnection: async (
    targetUserId: string,
    type: 'friend' | 'lend_borrow' | 'group_member' = 'friend',
    message?: string
  ) => {
    const response = await api.post<{
      success: boolean;
      connection: { id: string; status: string; createdAt: Date };
    }>('/users/connections', {
      targetUserId,
      type,
      message,
    });
    return response.data;
  },

  /**
   * Accept a connection request
   */
  acceptConnection: async (connectionId: string) => {
    const response = await api.post<{
      success: boolean;
      connection: { id: string; status: string; acceptedAt: Date };
    }>(`/users/connections/${connectionId}/accept`);
    return response.data;
  },

  /**
   * Reject a connection request
   */
  rejectConnection: async (connectionId: string) => {
    const response = await api.post<{
      success: boolean;
      message: string;
    }>(`/users/connections/${connectionId}/reject`);
    return response.data;
  },

  /**
   * Send an invitation to an unregistered user
   */
  sendInvitation: async (data: InvitationData) => {
    const response = await api.post<{
      success: boolean;
      invitation: Invitation;
    }>('/users/invitations', data);
    return response.data;
  },

  /**
   * Get all invitations sent by the user
   */
  getUserInvitations: async (): Promise<Invitation[]> => {
    const response = await api.get<{ invitations: Invitation[] }>('/users/invitations');
    return response.data.invitations;
  },

  /**
   * Resend an invitation
   */
  resendInvitation: async (invitationId: string) => {
    const response = await api.post<{
      success: boolean;
      invitation: { id: string; email: string; expiresAt: Date };
    }>(`/users/invitations/${invitationId}/resend`);
    return response.data;
  },

  /**
   * Cancel an invitation
   */
  cancelInvitation: async (invitationId: string) => {
    const response = await api.post<{
      success: boolean;
      message: string;
    }>(`/users/invitations/${invitationId}/cancel`);
    return response.data;
  },
};
