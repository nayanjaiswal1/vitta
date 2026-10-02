import { invalidateTransactionData } from '@config/queryClient';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { importApi } from '@services/api';
import { v4 as uuidv4 } from 'uuid';
import { toast } from 'react-hot-toast';

export interface FileSession {
  id: string;
  file: File;
  status: 'pending' | 'uploading' | 'parsed' | 'error' | 'confirmed';
  importId?: string;
  preview?: any;
  error?: string;
  progress?: number;
}

interface ImportSessionState {
  sessions: FileSession[];
  step: 'upload' | 'preview' | 'mapping' | 'confirm';
}

export function useImportSession() {
  const queryClient = useQueryClient();

  // Helper to read file as base64
  const readFileAsBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  // Get current state from React Query cache
  const getSessionState = (): ImportSessionState => {
    return queryClient.getQueryData(['import', 'session']) || { sessions: [], step: 'upload' };
  };

  // Update session state in React Query cache
  const updateSessionState = (updater: (prev: ImportSessionState) => ImportSessionState) => {
    queryClient.setQueryData(['import', 'session'], (prev: ImportSessionState | undefined) => {
      return updater(prev || { sessions: [], step: 'upload' });
    });
  };

  // Upload mutation - processes files and creates import sessions
  const uploadMutation = useMutation({
    mutationFn: async (files: File[]) => {
      const results: FileSession[] = [];

      for (const file of files) {
        const sessionId = uuidv4();
        const ext = file.name.split('.').pop()?.toLowerCase();
        const fileType = ext === 'csv' ? 'CSV' : ext === 'pdf' ? 'PDF' : 'EXCEL';

        try {
          // Add pending session
          const session: FileSession = {
            id: sessionId,
            file,
            status: 'uploading',
            progress: 10,
          };
          results.push(session);

          // Update cache immediately with pending session
          updateSessionState((prev) => ({
            ...prev,
            sessions: [...prev.sessions, session],
            step: 'preview',
          }));

          // Create import log
          const createResp = await importApi.createLog({
            type: fileType,
            fileName: file.name,
          });

          const importId = createResp.id;

          // Update progress
          updateSessionState((prev) => ({
            ...prev,
            sessions: prev.sessions.map((s) =>
              s.id === sessionId ? { ...s, importId, progress: 30 } : s,
            ),
          }));

          // Read file as base64
          const fileContent = await readFileAsBase64(file);

          // Update progress
          updateSessionState((prev) => ({
            ...prev,
            sessions: prev.sessions.map((s) => (s.id === sessionId ? { ...s, progress: 50 } : s)),
          }));

          // Parse file
          const parseResp = await importApi.parse({ fileContent, fileType });

          // Update with parsed data
          updateSessionState((prev) => ({
            ...prev,
            sessions: prev.sessions.map((s) =>
              s.id === sessionId
                ? {
                    ...s,
                    status: 'parsed',
                    preview: { data: parseResp },
                    progress: 100,
                  }
                : s,
            ),
          }));
        } catch (error: any) {
          console.error('Error processing file:', error);
          toast.error(`Failed to process ${file.name}: ${error.message || 'Unknown error'}`);

          // Update with error state
          updateSessionState((prev) => ({
            ...prev,
            sessions: prev.sessions.map((s) =>
              s.id === sessionId
                ? {
                    ...s,
                    status: 'error',
                    error: error.message || 'Failed to process file',
                    progress: 0,
                  }
                : s,
            ),
          }));
        }
      }

      return results;
    },
  });

  // Confirm mutation - confirms import and creates transactions
  const confirmMutation = useMutation({
    mutationFn: async () => {
      const state = getSessionState();
      const parsedSessions = state.sessions.filter(
        (s) => s.status === 'parsed' && s.importId && s.preview?.data?.transactions,
      );

      for (const session of parsedSessions) {
        if (!session.importId || !session.preview?.data?.transactions) continue;

        await importApi.confirm({
          importId: session.importId,
          transactions: session.preview.data.transactions,
        });

        // Update session status
        updateSessionState((prev) => ({
          ...prev,
          sessions: prev.sessions.map((s) =>
            s.id === session.id ? { ...s, status: 'confirmed' } : s,
          ),
        }));
      }
    },
    onSuccess: () => {
      invalidateTransactionData(queryClient);
      queryClient.invalidateQueries({ queryKey: ['import', 'history'] });
      toast.success('Import completed successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to confirm import');
    },
  });

  // Reset session state
  const resetSession = () => {
    queryClient.setQueryData(['import', 'session'], {
      sessions: [],
      step: 'upload',
    });
  };

  // Remove a specific session
  const removeSession = (id: string) => {
    updateSessionState((prev) => {
      const newSessions = prev.sessions.filter((s) => s.id !== id);
      return {
        sessions: newSessions,
        step: newSessions.length === 0 ? 'upload' : prev.step,
      };
    });
  };

  // Helper functions
  const handleUpload = async (files: File | File[]) => {
    const fileArray = Array.isArray(files) ? files : [files];
    await uploadMutation.mutateAsync(fileArray);
    return true;
  };

  const handleConfirm = async () => {
    await confirmMutation.mutateAsync();
  };

  const handleCancel = async () => {
    resetSession();
  };

  const state = getSessionState();

  return {
    sessions: state.sessions,
    step: state.step,
    uploadMutation,
    confirmMutation,
    cancelMutation: { isPending: false },
    handleUpload,
    handleConfirm,
    handleCancel,
    resetSession,
    removeSession,
  };
}
