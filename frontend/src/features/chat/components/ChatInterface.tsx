import { useEffect, useRef, useState } from 'react';
import {
  useStreamingChat,
  ChatMessage as ChatMessageType,
  ChatAction,
} from '../hooks/useStreamingChat';
import { ChatMessage } from './ChatMessage';
import { chatApi } from '@services/api';
import { toast } from 'react-hot-toast';

export interface ChatInterfaceProps {
  conversationId?: string;
  className?: string;
}

export function ChatInterface({ conversationId, className }: ChatInterfaceProps) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { sendMessage, isStreaming, messages, error, clearMessages } = useStreamingChat({
    onChunk: (content) => {
      // Auto-scroll to bottom when new content arrives
    },
    onComplete: (fullContent) => {
      // Stream completed successfully - no action needed
    },
    onError: (err) => {
      console.error('Streaming error:', err);
      toast.error('Failed to get response from AI assistant');
    },
  });

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isStreaming) return;

    await sendMessage(input, conversationId);
    setInput('');
  };

  const handleConfirmAction = async (action: ChatAction) => {
    // Handle action confirmation - call API to confirm the action
    try {
      await chatApi.confirmAction({
        actionId: action.id,
        conversationId,
      });
      toast.success('Action confirmed successfully');
    } catch (err) {
      console.error('Failed to confirm action:', err);
      toast.error('Failed to confirm action. Please try again.');
    }
  };

  const handleCancelAction = () => {
    // Handle action cancellation - call API to cancel the action
    toast.error('Action was cancelled');
  };

  return (
    <div className={`flex flex-col ${className || ''}`}>
      {/* Messages Display */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-muted-foreground py-8">
            <p>Start a conversation with the AI assistant</p>
            <p className="text-sm mt-2">Try asking: &quot;How much did I spend this month?&quot;</p>
          </div>
        )}

        {messages.map((msg: ChatMessageType) => (
          <ChatMessage
            key={msg.id}
            role={msg.role}
            content={msg.content}
            createdAt={msg.createdAt}
            citations={msg.citations}
            action={msg.action}
            onConfirmAction={handleConfirmAction}
            onCancelAction={handleCancelAction}
          />
        ))}

        {isStreaming && (
          <div className="flex justify-start">
            <div className="bg-muted rounded-lg px-4 py-2">
              <span className="animate-pulse">Thinking...</span>
            </div>
          </div>
        )}

        {error && <div className="text-danger text-sm p-2">Error: {error.message}</div>}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form onSubmit={handleSubmit} className="border-t p-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            disabled={isStreaming}
            className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <button
            type="submit"
            disabled={!input.trim() || isStreaming}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}
