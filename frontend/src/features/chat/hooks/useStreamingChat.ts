import { useState, useCallback, useRef } from 'react';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt?: Date;
  citations?: Citation[];
  action?: ChatAction;
}

export interface Citation {
  index: number;
  transactionId: string;
  transactionDetails?: TransactionDetails;
}

export interface TransactionDetails {
  id: string;
  date: string;
  description: string;
  amount: number;
  category?: string;
  type: 'income' | 'expense';
}

export interface ChatAction {
  type: 'create_transaction' | 'confirm_transaction' | 'cancel';
  data?: {
    amount?: number;
    description?: string;
    category?: string;
  };
}

export interface UseStreamingChatOptions {
  onChunk?: (content: string) => void;
  onComplete?: (fullContent: string) => void;
  onError?: (error: Error) => void;
}

export interface UseStreamingChatReturn {
  sendMessage: (message: string, conversationId?: string) => Promise<void>;
  isStreaming: boolean;
  error: Error | null;
  messages: ChatMessage[];
  clearMessages: () => void;
}

export function useStreamingChat(options?: UseStreamingChatOptions): UseStreamingChatReturn {
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
  }, []);

  const sendMessage = useCallback(
    async (message: string, conversationId?: string) => {
      // Cancel any existing request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      // Create new abort controller
      abortControllerRef.current = new AbortController();

      setIsStreaming(true);
      setError(null);

      // Add user message immediately
      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: message,
        createdAt: new Date(),
      };
      setMessages((prev) => [...prev, userMessage]);

      // Create placeholder for assistant response
      const assistantMessageId = `assistant-${Date.now()}`;
      const assistantMessage: ChatMessage = {
        id: assistantMessageId,
        role: 'assistant',
        content: '',
        createdAt: new Date(),
      };
      setMessages((prev) => [...prev, assistantMessage]);

      try {
        const response = await fetch('/api/chat/stream', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message,
            conversationId,
          }),
          signal: abortControllerRef.current.signal,
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to send message');
        }

        if (!response.body) {
          throw new Error('No response body');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let fullContent = '';
        let conversationIdResult: string | undefined;

        let shouldContinue = true;
        while (shouldContinue) {
          const { done, value } = await reader.read();

          if (done) {
            shouldContinue = false;
            break;
          }

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));

                if (data.type === 'chunk' && data.content) {
                  fullContent += data.content;
                  options?.onChunk?.(data.content);

                  // Update the assistant message in real-time
                  setMessages((prev) =>
                    prev.map((msg) =>
                      msg.id === assistantMessageId ? { ...msg, content: fullContent } : msg,
                    ),
                  );
                } else if (data.type === 'start') {
                  conversationIdResult = data.conversationId;
                } else if (data.type === 'done') {
                  // Stream complete
                } else if (data.error) {
                  throw new Error(data.error);
                }
              } catch {
                // Ignore parse errors for incomplete data
              }
            }
          }
        }

        options?.onComplete?.(fullContent);
      } catch (err) {
        // Ignore abort errors
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }

        const error = err instanceof Error ? err : new Error('Unknown error');
        setError(error);
        options?.onError?.(error);

        // Remove the assistant message if there was an error
        setMessages((prev) => prev.filter((msg) => msg.id !== assistantMessageId));
      } finally {
        setIsStreaming(false);
        abortControllerRef.current = null;
      }
    },
    [options],
  );

  return {
    sendMessage,
    isStreaming,
    error,
    messages,
    clearMessages,
  };
}
