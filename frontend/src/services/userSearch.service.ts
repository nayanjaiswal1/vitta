import api from './api';
import type { UserSearchResult, Connection, ConnectionRequest } from '@/types/auth.types';
export type { UserSearchResult, Connection, ConnectionRequest } from '@/types/auth.types';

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
    searchType: 'email' | 'phone' | 'name' = 'email',
  ): Promise<UserSearchResult[]> => {
    const response: any = await api.post<{ results: UserSearchResult[] }>('/users/search', {
      searchTerm,
      searchType,
    });
    return response.results;
  },

  /**
   * Get all user connections (friends)
   */
  getConnections: async (): Promise<Connection[]> => {
    const response: any = await api.get<{ connections: Connection[] }>('/users/connections');
    return response.connections;
  },

  /**
   * Get incoming connection requests
   */
  getConnectionRequests: async (): Promise<ConnectionRequest[]> => {
    const response: any = await api.get<{ requests: ConnectionRequest[] }>(
      '/users/connections/requests',
    );
    return response.requests;
  },

  /**
   * Get sent connection requests
   */
  getSentRequests: async (): Promise<ConnectionRequest[]> => {
    const response: any = await api.get<{ requests: ConnectionRequest[] }>(
      '/users/connections/sent',
    );
    return response.requests;
  },

  /**
   * Send a connection request to another user
   */
  createConnection: async (
    targetUserId: string,
    type: 'friend' | 'lend_borrow' | 'group_member' = 'friend',
    message?: string,
  ) => {
    const response: any = await api.post<{
      success: boolean;
      connection: { id: string; status: string; createdAt: Date };
    }>('/users/connections', {
      targetUserId,
      type,
      message,
    });
    return response;
  },

  /**
   * Accept a connection request
   */
  acceptConnection: async (connectionId: string) => {
    const response: any = await api.post<{
      success: boolean;
      connection: { id: string; status: string; acceptedAt: Date };
    }>(`/users/connections/${connectionId}/accept`);
    return response;
  },

  /**
   * Reject a connection request
   */
  rejectConnection: async (connectionId: string) => {
    const response: any = await api.post<{
      success: boolean;
      message: string;
    }>(`/users/connections/${connectionId}/reject`);
    return response;
  },

  /**
   * Send an invitation to an unregistered user
   */
  sendInvitation: async (data: InvitationData) => {
    const response: any = await api.post<{
      success: boolean;
      invitation: Invitation;
    }>('/users/invitations', data);
    return response;
  },

  /**
   * Get all invitations sent by the user
   */
  getUserInvitations: async (): Promise<Invitation[]> => {
    const response: any = await api.get<{ invitations: Invitation[] }>('/users/invitations');
    return response.invitations;
  },

  /**
   * Resend an invitation
   */
  resendInvitation: async (invitationId: string) => {
    const response: any = await api.post<{
      success: boolean;
      invitation: { id: string; email: string; expiresAt: Date };
    }>(`/users/invitations/${invitationId}/resend`);
    return response;
  },

  /**
   * Cancel an invitation
   */
  cancelInvitation: async (invitationId: string) => {
    const response: any = await api.post<{
      success: boolean;
      message: string;
    }>(`/users/invitations/${invitationId}/cancel`);
    return response;
  },
};
