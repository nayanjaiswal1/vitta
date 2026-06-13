import { Bot, User, CheckCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ExtractedDataCard from './ExtractedDataCard';
import type { ExtractedData } from './ExtractedDataCard';

export interface FileInfo {
  fileName: string;
  name: string;
  size: number;
  type: string;
  filePath?: string;
}

export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  action?: 'confirm_transaction' | 'cancel_extraction' | string;
  extractedData?: ExtractedData;
  fileInfo?: FileInfo;
  requestId?: string;
  responseId?: string;
  transactionCard?: {
    transactionId: string;
    title: string;
    subtitle?: string;
    amount: number;
    currency: string;
    status?: string;
    scope?: string;
  };
}

export interface Suggestion {
  text: string;
  category?: string;
}

interface ChatMessagesProps {
  messages: Message[];
  messagesEndRef: React.RefObject<HTMLDivElement>;
  processingStage: string;
  getProcessingMessage: () => string;
  handleConfirmTransaction: (data: ExtractedData) => void;
  handleCancelExtraction: () => void;
  isSubmitting: boolean;
  suggestions?: Suggestion[];
  handleSuggestion: (suggestion: string) => void;
  onOpenTransaction?: (transactionId: string) => void;
}

export default function ChatMessages({
  messages,
  messagesEndRef,
  processingStage,
  getProcessingMessage,
  handleConfirmTransaction,
  handleCancelExtraction,
  isSubmitting,
  suggestions,
  handleSuggestion,
  onOpenTransaction,
}: ChatMessagesProps) {
  return (
    <div className="flex-1 space-y-4 overflow-y-auto p-4">
      {messages.map((msg, index) => (
        <div key={index}>
          <div className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'assistant' && (
              <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
                <Bot className="h-4 w-4 text-primary" />
              </div>
            )}
            <div
              className={`max-w-[75%] rounded-lg px-3 py-2 ${
                msg.role === 'user'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-foreground'
              }`}
            >
              <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
              {msg.action && (
                <div className="mt-2 rounded border-t border-border pt-2">
                  <div className="flex items-center gap-1 text-xs text-success">
                    <CheckCircle className="h-3 w-3" />
                    <span>Action: {typeof msg.action === 'string' ? msg.action : msg.action}</span>
                  </div>
                </div>
              )}
              <p className="mt-1 text-xs opacity-70">
                {new Date(msg.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
            {msg.role === 'user' && (
              <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-muted">
                <User className="h-4 w-4 text-muted-foreground" />
              </div>
            )}
          </div>

          {msg.extractedData && (
            <div className="ml-9 mt-2">
              <ExtractedDataCard
                data={msg.extractedData}
                onConfirm={handleConfirmTransaction}
                onCancel={handleCancelExtraction}
                isSubmitting={isSubmitting}
              />
            </div>
          )}

          {msg.transactionCard && (
            <div className="ml-9 mt-2">
              <Button
                onClick={() => onOpenTransaction?.(msg.transactionCard!.transactionId)}
                variant="outline"
                className="w-full max-w-md rounded-2xl p-4 text-left shadow-sm transition hover:border-border-strong hover:shadow"
              >
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  {msg.transactionCard.scope || 'transaction'}
                  {' • '}
                  {msg.transactionCard.status || 'confirmed'}
                </p>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  {msg.transactionCard.title}
                </p>
                {msg.transactionCard.subtitle ? (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {msg.transactionCard.subtitle}
                  </p>
                ) : null}
                <p className="mt-3 text-sm font-medium text-foreground">
                  {msg.transactionCard.currency} {Number(msg.transactionCard.amount).toFixed(2)}
                </p>
              </Button>
            </div>
          )}
        </div>
      ))}

      {processingStage !== 'idle' && processingStage !== 'done' && (
        <div className="flex items-start gap-2">
          <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
          </div>
          <div className="rounded-lg bg-muted px-3 py-2">
            <p className="text-sm text-foreground">{getProcessingMessage()}</p>
          </div>
        </div>
      )}

      <div ref={messagesEndRef} />

      {messages.length === 1 &&
        suggestions &&
        Array.isArray(suggestions) &&
        suggestions.length > 0 && (
          <div className="border-t px-4 py-3">
            <p className="mb-2 text-xs font-medium text-muted-foreground">Quick suggestions:</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.slice(0, 3).map((suggestion: Suggestion, index: number) => (
                <Button
                  key={index}
                  onClick={() =>
                    handleSuggestion(
                      (suggestion as any).command || suggestion.text || (suggestion as any),
                    )
                  }
                  variant="ghost"
                  size="sm"
                  className="rounded-full"
                >
                  {suggestion.text || (suggestion as any)}
                </Button>
              ))}
            </div>
          </div>
        )}
    </div>
  );
}
