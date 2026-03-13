import { useEffect, useCallback, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWebSocket } from './useWebSocket';
import { API_CONFIG } from '@/config/api.config';
import { queryKeys } from '@/lib/queryKeys';

interface WebSocketEventData {
  groupId: string;
  [key: string]: unknown;
}

export function useGroupWebSocket(groupId: string) {
  const queryClient = useQueryClient();
  const { connected, on, off, emit } = useWebSocket({
    namespace: `/groups/${groupId}`,
    autoConnect: API_CONFIG.websocket.enabled,
  });

  // Store on/off functions in refs to prevent effect re-runs
  const onRef = useRef(on);
  const offRef = useRef(off);

  useEffect(() => {
    onRef.current = on;
    offRef.current = off;
  }, [on, off]);

  const handleTransactionCreated = useCallback(
    (data: WebSocketEventData) => {
      if (data.groupId === groupId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.groups.detail(groupId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.groups.transactions(groupId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.groups.balances(groupId) });
      }
    },
    [groupId, queryClient],
  );

  const handleTransactionUpdated = useCallback(
    (data: WebSocketEventData) => {
      if (data.groupId === groupId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.groups.detail(groupId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.groups.transactions(groupId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.groups.balances(groupId) });
      }
    },
    [groupId, queryClient],
  );

  const handleTransactionDeleted = useCallback(
    (data: WebSocketEventData) => {
      if (data.groupId === groupId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.groups.detail(groupId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.groups.transactions(groupId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.groups.balances(groupId) });
      }
    },
    [groupId, queryClient],
  );

  const handleMemberJoined = useCallback(
    (data: WebSocketEventData) => {
      if (data.groupId === groupId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.groups.members(groupId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.groups.balances(groupId) });
      }
    },
    [groupId, queryClient],
  );

  const handleMemberLeft = useCallback(
    (data: WebSocketEventData) => {
      if (data.groupId === groupId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.groups.members(groupId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.groups.balances(groupId) });
      }
    },
    [groupId, queryClient],
  );

  const handleSettlementRecorded = useCallback(
    (data: WebSocketEventData) => {
      if (data.groupId === groupId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.groups.balances(groupId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.groups.transactions(groupId) });
      }
    },
    [groupId, queryClient],
  );

  const handlePresenceUpdate = useCallback(
    (data: WebSocketEventData) => {
      if (data.groupId === groupId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.groups.presence(groupId) });
      }
    },
    [groupId, queryClient],
  );

  useEffect(() => {
    if (!connected || !API_CONFIG.websocket.enabled) return;

    // Use ref.current to access stable on/off functions
    const onFn = onRef.current;
    const offFn = offRef.current;

    // Register event listeners
    onFn('transaction:created', handleTransactionCreated);
    onFn('transaction:updated', handleTransactionUpdated);
    onFn('transaction:deleted', handleTransactionDeleted);
    onFn('member:joined', handleMemberJoined);
    onFn('member:left', handleMemberLeft);
    onFn('settlement:recorded', handleSettlementRecorded);
    onFn('presence:update', handlePresenceUpdate);

    // Cleanup function - remove all event listeners
    return () => {
      offFn('transaction:created', handleTransactionCreated);
      offFn('transaction:updated', handleTransactionUpdated);
      offFn('transaction:deleted', handleTransactionDeleted);
      offFn('member:joined', handleMemberJoined);
      offFn('member:left', handleMemberLeft);
      offFn('settlement:recorded', handleSettlementRecorded);
      offFn('presence:update', handlePresenceUpdate);
    };
  }, [
    connected,
    // Removed 'on' and 'off' from dependencies - using refs instead
    handleTransactionCreated,
    handleTransactionUpdated,
    handleTransactionDeleted,
    handleMemberJoined,
    handleMemberLeft,
    handleSettlementRecorded,
    handlePresenceUpdate,
  ]);

  const emitPresence = (status: 'viewing' | 'editing' | 'offline') => {
    emit('presence:update', { status, timestamp: new Date().toISOString() });
  };

  const notifyTyping = (field: string) => {
    emit('user:typing', { field, timestamp: new Date().toISOString() });
  };

  return {
    connected,
    emitPresence,
    notifyTyping,
  };
}
