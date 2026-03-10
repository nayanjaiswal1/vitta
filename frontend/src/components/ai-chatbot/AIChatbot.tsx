import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { accountsApi, chatApi } from '@services/api';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { FeatureFlag } from '@/config/subscription-config';
import { useNavigate } from 'react-router-dom';
import ChatFloatingButton from './ChatFloatingButton';
import ChatHeader from './ChatHeader';
import ChatMessages, { Message } from './ChatMessages';
import { ExtractedData } from './ExtractedDataCard';
import ChatInput from './ChatInput';
import { useStreamingChat } from '@/features/chat/hooks/useStreamingChat';

export default function AIChatbot() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { hasAccess } = useFeatureAccess(FeatureFlag.AI_ASSISTANT);
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [message, setMessage] = useState('');
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [selectedProvider, setSelectedProvider] = useState('ocr_space');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [processingStage, setProcessingStage] = useState<
    'idle' | 'uploading' | 'processing' | 'extracting' | 'done'
  >('idle');
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: suggestions } = useQuery({
    queryKey: ['chat-suggestions'],
    queryFn: chatApi.getSuggestions,
    enabled: isOpen && hasAccess,
  });

  const { data: accounts } = useQuery({
    queryKey: ['accounts'],
    queryFn: accountsApi.getAll,
    enabled: isOpen && hasAccess,
  });

  const accountList = Array.isArray(accounts) ? accounts : (accounts as any)?.accounts || [];

  // Use streaming chat hook
  const { sendMessage, isStreaming } = useStreamingChat({
    onChunk: (_content) => {
      // Messages are updated automatically in the hook
    },
    onComplete: (_fullContent) => {
      // Stream complete
    },
    onError: (err) => {
      const errorMessage: Message = {
        role: 'assistant',
        content: `Sorry, I encountered an error: ${err.message}`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    },
  });

  // Load conversation history when conversationId changes
  useEffect(() => {
    if (activeConversationId && isOpen) {
      chatApi
        .getConversationMessages(activeConversationId)
        .then((response: any) => {
          const historicalMessages: Message[] = (response.data || []).map((msg: any) => ({
            role: msg.role as 'user' | 'assistant',
            content: msg.content,
            timestamp: new Date(msg.createdAt),
            intent: msg.intent,
            action: msg.actionResult?.transactionCard ? msg.intent : undefined,
            transactionCard: msg.actionResult?.transactionCard,
          }));
          setMessages(historicalMessages);
        })
        .catch(() => {
          // Ignore errors loading history
        });
    }
  }, [activeConversationId, isOpen]);

  const uploadDocumentMutation = useMutation({
    mutationFn: ({ file, provider }: { file: File; provider?: string }) => {
      setProcessingStage('uploading');
      return chatApi.uploadDocument(
        file,
        activeConversationId || undefined,
        selectedAccountId || undefined,
        provider,
      );
    },
    onSuccess: (response) => {
      setProcessingStage('done');

      const userMessage: Message = {
        role: 'user',
        content: `Uploaded: ${response.fileInfo.fileName}`,
        timestamp: new Date(),
        fileInfo: response.fileInfo,
      };

      const assistantMessage: Message = {
        role: 'assistant',
        content:
          "I've extracted the transaction details from your document. Please review and confirm:",
        timestamp: new Date(),
        extractedData: response.extractedData,
        requestId: response.requestId,
        responseId: response.responseId,
      };

      setMessages((prev) => [...prev, userMessage, assistantMessage]);
      setProcessingStage('idle');
    },
    onError: (error: Error) => {
      setProcessingStage('idle');
      const errorMessage: Message = {
        role: 'assistant',
        content: `Sorry, I couldn't process the document. ${(error as any).response?.data?.message || 'Please try again.'}`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    },
  });

  const confirmDocumentMutation = useMutation({
    mutationFn: (data: {
      requestId: string;
      responseId?: string;
      accountId: string;
      extractedData: ExtractedData;
    }) =>
      chatApi.confirmDocument({
        requestId: data.requestId,
        responseId: data.responseId,
        accountId: data.accountId,
        conversationId: activeConversationId || undefined,
        extractedData: data.extractedData,
      }),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      const successMessage: Message = {
        role: 'assistant',
        content: response.message || 'Transaction added successfully.',
        timestamp: new Date(),
        transactionCard: response.transactionCard,
      };
      setMessages((prev) => [...prev, successMessage]);
    },
    onError: (error: Error) => {
      const errorMessage: Message = {
        role: 'assistant',
        content: `Failed to create transaction: ${(error as any).response?.data?.message || 'Please try again.'}`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    },
  });

  const handlePaperclipClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
      if (!allowedTypes.includes(file.type)) {
        alert('Only JPG, PNG, and PDF files are allowed');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        alert('File size must be less than 10MB');
        return;
      }
      setSelectedFile(file);
    }
    if (e.target) {
      e.target.value = '';
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
  };

  const handleSend = async () => {
    if (selectedFile) {
      const fileToUpload = selectedFile;
      setSelectedFile(null);
      await handleFileSelected(fileToUpload, selectedProvider);
      return;
    }

    if (!message.trim()) return;

    const userMessage: Message = {
      role: 'user',
      content: message,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    const messageToSend = message;
    setMessage('');

    // Use streaming chat
    await sendMessage(messageToSend, activeConversationId || undefined);
  };

  const handleFileSelected = async (file: File, provider?: string) => {
    if (!selectedAccountId) {
      const errorMessage: Message = {
        role: 'assistant',
        content: 'Select an account before uploading an invoice or receipt.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
      return;
    }

    setProcessingStage('processing');
    setTimeout(() => setProcessingStage('extracting'), 1000);
    await uploadDocumentMutation.mutateAsync({ file, provider: provider || selectedProvider });
  };

  const handleConfirmTransaction = async (extractedData: ExtractedData) => {
    const updatedMessages = messages.map((msg, index) => {
      if (index === messages.length - 1 && msg.extractedData) {
        return { ...msg, extractedData: undefined };
      }
      return msg;
    });
    setMessages(updatedMessages);

    if (!accountList.length) {
      const errorMessage: Message = {
        role: 'assistant',
        content: 'Please create at least one account first before adding transactions.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
      return;
    }

    if (!selectedAccountId) {
      const errorMessage: Message = {
        role: 'assistant',
        content: 'Select an account before confirming this document.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
      return;
    }

    const latestDocumentMessage = [...messages]
      .reverse()
      .find((entry) => entry.requestId && entry.extractedData);

    if (!latestDocumentMessage?.requestId) {
      const errorMessage: Message = {
        role: 'assistant',
        content: 'The uploaded document request could not be found. Upload the file again.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
      return;
    }

    await confirmDocumentMutation.mutateAsync({
      requestId: latestDocumentMessage.requestId,
      responseId: latestDocumentMessage.responseId,
      accountId: selectedAccountId,
      extractedData,
    });
  };

  const handleCancelExtraction = () => {
    setMessages((prev) =>
      prev.filter((msg, index) => index !== prev.length - 1 || !msg.extractedData),
    );

    const cancelMessage: Message = {
      role: 'assistant',
      content: 'No problem! Is there anything else I can help you with?',
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, cancelMessage]);
  };

  const handleSuggestion = (suggestion: string) => {
    setMessage(suggestion);
  };

  useEffect(() => {
    if (isOpen && !isMinimized) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isMinimized]);

  useEffect(() => {
    if (processingStage === 'uploading') {
      setTimeout(() => setProcessingStage('processing'), 500);
    } else if (processingStage === 'processing') {
      setTimeout(() => setProcessingStage('extracting'), 1500);
    }
  }, [processingStage]);

  useEffect(() => {
    if (accountList.length === 1 && !selectedAccountId) {
      setSelectedAccountId(accountList[0].id);
    }
  }, [accountList, selectedAccountId]);

  if (!hasAccess) {
    return null;
  }

  const getProcessingMessage = () => {
    switch (processingStage) {
      case 'uploading':
        return 'Uploading document...';
      case 'processing':
        return 'Processing document...';
      case 'extracting':
        return 'Extracting transaction data...';
      default:
        return '';
    }
  };

  return (
    <>
      {!isOpen && <ChatFloatingButton onClick={() => setIsOpen(true)} />}

      {isOpen && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex w-96 flex-col rounded-lg bg-card text-card-foreground shadow-2xl transition-all ${isMinimized ? 'h-14' : 'h-[600px]'}`}
        >
          <ChatHeader
            isMinimized={isMinimized}
            onMinimize={() => setIsMinimized(!isMinimized)}
            onClose={() => setIsOpen(false)}
          />

          {!isMinimized && (
            <>
              <ChatMessages
                messages={messages}
                messagesEndRef={messagesEndRef}
                processingStage={processingStage}
                getProcessingMessage={getProcessingMessage}
                handleConfirmTransaction={handleConfirmTransaction}
                handleCancelExtraction={handleCancelExtraction}
                isSubmitting={confirmDocumentMutation.isPending}
                suggestions={
                  suggestions?.map((s: any) => ({
                    text: s.data?.text || s.type,
                    category: s.type,
                  })) || []
                }
                handleSuggestion={handleSuggestion}
                onOpenTransaction={(transactionId) =>
                  navigate(`/transactions?transactionId=${transactionId}`)
                }
              />

              <ChatInput
                message={message}
                setMessage={setMessage}
                handleSend={handleSend}
                isPending={isStreaming}
                fileInputRef={fileInputRef}
                handlePaperclipClick={handlePaperclipClick}
                handleFileInputChange={handleFileInputChange}
                selectedFile={selectedFile}
                handleRemoveFile={handleRemoveFile}
                selectedProvider={selectedProvider}
                setSelectedProvider={setSelectedProvider}
                processingStage={processingStage}
                accounts={accountList.map((account: any) => ({
                  id: account.id,
                  name: account.name,
                }))}
                selectedAccountId={selectedAccountId}
                setSelectedAccountId={setSelectedAccountId}
              />
            </>
          )}
        </div>
      )}
    </>
  );
}
