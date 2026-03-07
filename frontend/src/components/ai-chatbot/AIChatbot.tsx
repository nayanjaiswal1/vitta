import { useState, useRef, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { chatApi, transactionsApi, accountsApi } from '@services/api';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { FeatureFlag } from '@/config/subscription-config';
import { useNavigate } from 'react-router-dom';

// Components
import ChatFloatingButton from './ChatFloatingButton';
import ChatHeader from './ChatHeader';
import ChatMessages, { Message } from './ChatMessages';
import ExtractedDataCard, { ExtractedData } from './ExtractedDataCard';
import { Transaction } from '@/types';
import ChatInput from './ChatInput';

export default function AIChatbot() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { hasAccess } = useFeatureAccess(FeatureFlag.AI_ASSISTANT);
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [message, setMessage] = useState('');
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [selectedProvider, setSelectedProvider] = useState('ocr_space');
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

  const uploadDocumentMutation = useMutation({
    mutationFn: ({ file, provider }: { file: File; provider?: string }) => {
      setProcessingStage('uploading');
      return chatApi.uploadDocument(file, activeConversationId || undefined, undefined, provider);
    },
    onSuccess: (response) => {
      setProcessingStage('done');

      // Add user message showing file uploaded
      const userMessage: Message = {
        role: 'user',
        content: `📎 Uploaded: ${response.fileInfo.fileName}`,
        timestamp: new Date(),
        fileInfo: response.fileInfo,
      };

      // Add assistant message with extracted data
      const assistantMessage: Message = {
        role: 'assistant',
        content:
          "I've extracted the transaction details from your document. Please review and confirm:",
        timestamp: new Date(),
        extractedData: response.extractedData,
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

  const createTransactionMutation = useMutation({
    mutationFn: (data: Partial<Transaction>) => transactionsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      const successMessage: Message = {
        role: 'assistant',
        content: '✅ Transaction added successfully!',
        timestamp: new Date(),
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

  const sendMessageMutation = useMutation({
    mutationFn: (data: { message: string; conversationId?: string }) => chatApi.sendMessage(data),
    onSuccess: (response) => {
      setActiveConversationId(response.conversationId || activeConversationId);
      const assistantMessage: Message = {
        role: 'assistant',
        content: response.message,
        action: response.action,
        timestamp: new Date(),
        transactionCard: response.actionResult?.transactionCard,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    },
  });

  const handlePaperclipClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      // Validate file type and size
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
    // Reset file input
    if (e.target) {
      e.target.value = '';
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
  };

  const handleSend = async () => {
    // If a file is selected, upload it instead of sending a message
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
    setMessage('');

    await sendMessageMutation.mutateAsync({
      message,
      conversationId: activeConversationId || undefined,
    });
  };

  const handleFileSelected = async (file: File, provider?: string) => {
    setProcessingStage('processing');

    // Simulate progress stages
    setTimeout(() => setProcessingStage('extracting'), 1000);

    await uploadDocumentMutation.mutateAsync({ file, provider: provider || selectedProvider });
  };

  const handleConfirmTransaction = async (extractedData: ExtractedData) => {
    // Get the last message with extracted data to update it
    const updatedMessages = messages.map((msg, index) => {
      if (index === messages.length - 1 && msg.extractedData) {
        return { ...msg, extractedData: null }; // Remove extracted data card
      }
      return msg;
    });
    setMessages(updatedMessages);

    // Find the file info from the previous message
    const fileMessage = messages.find((msg) => msg.fileInfo);
    const filePath = fileMessage?.fileInfo?.filePath;

    // Get default account (first account)
    const accountList = Array.isArray(accounts) ? accounts : (accounts as any)?.accounts || [];
    const defaultAccount = accountList[0];

    if (!defaultAccount) {
      const errorMessage: Message = {
        role: 'assistant',
        content: 'Please create at least one account first before adding transactions.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
      return;
    }

    // Create transaction
    const transactionData = {
      description: extractedData.description,
      amount: extractedData.amount,
      type: (extractedData.type === 'income' ? 'income' : 'expense') as 'income' | 'expense',
      date: extractedData.date || new Date().toISOString().split('T')[0],
      accountId: defaultAccount.id,
      categoryId: extractedData.categoryId,
      notes: extractedData.items ? `Items: ${extractedData.items.join(', ')}` : null,
      attachments: filePath ? [filePath] : [],
      metadata: {
        source: 'document_upload',
        merchantName: extractedData.merchantName,
        confidence: extractedData.confidence,
      },
    };

    await createTransactionMutation.mutateAsync(transactionData as any);
  };

  const handleCancelExtraction = () => {
    // Remove the last message with extracted data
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

  // Simulate processing stages
  useEffect(() => {
    if (processingStage === 'uploading') {
      setTimeout(() => setProcessingStage('processing'), 500);
    } else if (processingStage === 'processing') {
      setTimeout(() => setProcessingStage('extracting'), 1500);
    }
  }, [processingStage]);

  // Don't render if user doesn't have access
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
                isSubmitting={createTransactionMutation.isPending}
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
                isPending={sendMessageMutation.isPending}
                fileInputRef={fileInputRef}
                handlePaperclipClick={handlePaperclipClick}
                handleFileInputChange={handleFileInputChange}
                selectedFile={selectedFile}
                handleRemoveFile={handleRemoveFile}
                selectedProvider={selectedProvider}
                setSelectedProvider={setSelectedProvider}
                processingStage={processingStage}
              />
            </>
          )}
        </div>
      )}
    </>
  );
}
