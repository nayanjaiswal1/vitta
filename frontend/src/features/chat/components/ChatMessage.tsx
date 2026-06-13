import { useState } from 'react';
import { Citation, TransactionDetails, ChatAction } from '../hooks/useStreamingChat';
import { Button } from '@/components/ui/button';

interface ChatMessageProps {
  role: 'user' | 'assistant';
  content: string;
  createdAt?: Date;
  citations?: Citation[];
  action?: ChatAction;
  onConfirmAction?: (action: ChatAction) => void;
  onCancelAction?: () => void;
}

export function ChatMessage({
  role,
  content,
  createdAt,
  citations = [],
  action,
  onConfirmAction,
  onCancelAction,
}: ChatMessageProps) {
  const [activeCitation, setActiveCitation] = useState<number | null>(null);

  // Parse content for citation markers [N]
  const renderContentWithCitations = () => {
    if (citations.length === 0) {
      return content;
    }

    // Split content by citation markers
    const parts = content.split(/(\[\d+\])/g);

    return parts.map((part, index) => {
      const citationMatch = part.match(/\[(\d+)\]/);
      if (citationMatch) {
        const citationIndex = parseInt(citationMatch[1], 10);
        const citation = citations.find((c) => c.index === citationIndex);

        return (
          <Button
            key={index}
            type="button"
            variant="ghost"
            size="sm"
            className="citation-marker mx-0.5 text-xs font-semibold text-primary hover:text-primary cursor-pointer align-top"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setActiveCitation(activeCitation === citationIndex ? null : citationIndex);
            }}
            aria-label={`View citation ${citationIndex}`}
          >
            [{citationIndex}]
          </Button>
        );
      }
      return part;
    });
  };

  // Render action buttons for transaction creation
  const renderActionButtons = () => {
    if (!action || role !== 'assistant') {
      return null;
    }

    if (action.type === 'create_transaction' && action.data) {
      return (
        <div className="mt-3 p-3 bg-warning/10 border border-warning/30 rounded-lg">
          <p className="text-sm font-medium text-warning mb-2">Create this transaction?</p>
          <div className="text-sm text-warning mb-3">
            <p>
              <strong>Amount:</strong> ${action.data.amount}
            </p>
            {action.data.description && (
              <p>
                <strong>Description:</strong> {action.data.description}
              </p>
            )}
            {action.data.category && (
              <p>
                <strong>Category:</strong> {action.data.category}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onConfirmAction?.(action)}
              className="px-3 py-1.5 text-sm bg-success text-white rounded-md hover:bg-success/10 transition-colors"
            >
              Confirm
            </button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onCancelAction}
              className="px-3 py-1.5 text-muted-foreground rounded-md"
            >
              Cancel
            </Button>
          </div>
        </div>
      );
    }

    return null;
  };

  // Render citation popover/tooltip
  const renderCitationPopover = () => {
    if (activeCitation === null) {
      return null;
    }

    const citation = citations.find((c) => c.index === activeCitation);
    if (!citation || !citation.transactionDetails) {
      return null;
    }

    const details = citation.transactionDetails;
    const isIncome = details.type === 'income';

    return (
      <div className="absolute z-10 mt-1 w-64 p-3 bg-card border border-border rounded-lg shadow-lg text-sm">
        <div className="font-medium text-muted-foreground mb-1">{details.description}</div>
        <div className="space-y-1 text-muted-foreground">
          <p>
            <span className="text-muted-foreground">Date:</span> {details.date}
          </p>
          <p>
            <span className="text-muted-foreground">Amount:</span>{' '}
            <span className={isIncome ? 'text-success' : 'text-destructive'}>
              {isIncome ? '+' : '-'}${details.amount.toFixed(2)}
            </span>
          </p>
          {details.category && (
            <p>
              <span className="text-muted-foreground">Category:</span> {details.category}
            </p>
          )}
        </div>
      </div>
    );
  };

  const isAssistant = role === 'assistant';
  const hasCitations = citations.length > 0;

  return (
    <div className={`flex ${isAssistant ? 'justify-start' : 'justify-end'}`}>
      <div
        className={`max-w-[80%] rounded-lg px-4 py-2 ${
          isAssistant ? 'bg-muted' : 'bg-primary text-primary-foreground'
        }`}
      >
        <div className="relative whitespace-pre-wrap">
          {renderContentWithCitations()}
          {hasCitations && renderCitationPopover()}
        </div>

        {renderActionButtons()}

        {createdAt && (
          <span className="text-xs opacity-70 mt-1 block">
            {new Date(createdAt).toLocaleTimeString()}
          </span>
        )}
      </div>
    </div>
  );
}
