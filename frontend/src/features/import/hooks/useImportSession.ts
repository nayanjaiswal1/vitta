import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { importApi } from '@services/api';
import { v4 as uuidv4 } from 'uuid';

export interface FileSession {
  id: string;
  file: File;
  status: 'pending' | 'uploading' | 'parsed' | 'error' | 'confirmed';
  importId?: string;
  preview?: any;
  error?: string;
  progress?: number;
}

export function useImportSession() {
  const queryClient = useQueryClient();
  const [sessions, setSessions] = useState<FileSession[]>([]);
  const [step, setStep] = useState<'upload' | 'preview' | 'mapping' | 'confirm'>('upload');

  // Helper to update a session
  const updateSession = (id: string, updates: Partial<FileSession>) => {
    setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
  };

  const processFile = async (session: FileSession) => {
    try {
      updateSession(session.id, { status: 'uploading', progress: 10 });

      // Determine file type
      const ext = session.file.name.split('.').pop()?.toLowerCase();
      const fileType = ext === 'csv' ? 'CSV' : ext === 'pdf' ? 'PDF' : 'EXCEL';

      // Create import log
      const createResp = await importApi.createLog({ type: fileType, fileName: session.file.name });
      updateSession(session.id, { importId: createResp.data.id, progress: 30 });

      // Read file as base64
      const fileContent = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(session.file);
      });
      updateSession(session.id, { progress: 50 });

      // Parse file
      const parseResp = await importApi.parse({ fileContent, fileType });

      updateSession(session.id, {
        status: 'parsed',
        preview: { data: parseResp.data },
        progress: 100,
      });

      return parseResp;
    } catch (error: any) {
      console.error('Error processing file:', error);
      updateSession(session.id, {
        status: 'error',
        error: error.message || 'Failed to process file',
        progress: 0,
      });
      throw error;
    }
  };

  const uploadMutation = useMutation({
    mutationFn: async (files: File[]) => {
      const newSessions = files.map((file) => ({
        id: uuidv4(),
        file,
        status: 'pending' as const,
        progress: 0,
      }));

      setSessions((prev) => [...prev, ...newSessions]);
      setStep('preview');

      // Process files sequentially (or parallel if preferred)
      for (const session of newSessions) {
        await processFile(session).catch(() => {}); // Catch error to continue processing others
      }
    },
  });

  const confirmMutation = useMutation({
    mutationFn: async () => {
      const parsedSessions = sessions.filter(
        (s) => s.status === 'parsed' && s.importId && s.preview?.data?.transactions,
      );

      for (const session of parsedSessions) {
        if (!session.importId || !session.preview?.data?.transactions) continue;

        await importApi.confirm({
          importId: session.importId,
          transactions: session.preview.data.transactions,
        });

        updateSession(session.id, { status: 'confirmed' });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      // Don't reset immediately, let user see success state
      // resetSession();
    },
  });

  const resetSession = () => {
    setStep('upload');
    setSessions([]);
  };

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

  const removeSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    if (sessions.length <= 1) {
      resetSession();
    }
  };

  return {
    sessions,
    step,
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
