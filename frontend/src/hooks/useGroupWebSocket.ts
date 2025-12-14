import { useEffect, useCallback, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWebSocket } from './useWebSocket';
import { API_CONFIG } from '@/config/api.config';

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

  // Create stable handlers using useCallback
  const handleTransactionCreated = useCallback(
    (data: any) => {
      console.log('Transaction created:', data);
      if (data.groupId === groupId) {
        queryClient.invalidateQueries({ queryKey: ['groups', groupId] });
        queryClient.invalidateQueries({ queryKey: ['group-transactions', groupId] });
        queryClient.invalidateQueries({ queryKey: ['group-balances', groupId] });
      }
    },
    [groupId, queryClient],
  );

  const handleTransactionUpdated = useCallback(
    (data: any) => {
      console.log('Transaction updated:', data);
      if (data.groupId === groupId) {
        queryClient.invalidateQueries({ queryKey: ['groups', groupId] });
        queryClient.invalidateQueries({ queryKey: ['group-transactions', groupId] });
        queryClient.invalidateQueries({ queryKey: ['group-balances', groupId] });
      }
    },
    [groupId, queryClient],
  );

  const handleTransactionDeleted = useCallback(
    (data: any) => {
      console.log('Transaction deleted:', data);
      if (data.groupId === groupId) {
        queryClient.invalidateQueries({ queryKey: ['groups', groupId] });
        queryClient.invalidateQueries({ queryKey: ['group-transactions', groupId] });
        queryClient.invalidateQueries({ queryKey: ['group-balances', groupId] });
      }
    },
    [groupId, queryClient],
  );

  const handleMemberJoined = useCallback(
    (data: any) => {
      console.log('Member joined:', data);
      if (data.groupId === groupId) {
        queryClient.invalidateQueries({ queryKey: ['group-members', groupId] });
        queryClient.invalidateQueries({ queryKey: ['group-balances', groupId] });
      }
    },
    [groupId, queryClient],
  );

  const handleMemberLeft = useCallback(
    (data: any) => {
      console.log('Member left:', data);
      if (data.groupId === groupId) {
        queryClient.invalidateQueries({ queryKey: ['group-members', groupId] });
        queryClient.invalidateQueries({ queryKey: ['group-balances', groupId] });
      }
    },
    [groupId, queryClient],
  );

  const handleSettlementRecorded = useCallback(
    (data: any) => {
      console.log('Settlement recorded:', data);
      if (data.groupId === groupId) {
        queryClient.invalidateQueries({ queryKey: ['group-balances', groupId] });
        queryClient.invalidateQueries({ queryKey: ['group-transactions', groupId] });
      }
    },
    [groupId, queryClient],
  );

  const handlePresenceUpdate = useCallback(
    (data: any) => {
      console.log('Presence updated:', data);
      if (data.groupId === groupId) {
        queryClient.invalidateQueries({ queryKey: ['group-presence', groupId] });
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
