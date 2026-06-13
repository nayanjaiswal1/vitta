import { useState, useEffect, useRef } from 'react';
import { transactionsApi } from '@services/api';
import { Lightbulb, TrendingUp, Clock, X } from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';
import { Button } from '@/components/ui/button';

interface TransactionSuggestion {
  patternId: string;
  description: string;
  merchantName?: string;
  type: 'income' | 'expense' | 'transfer';
  categoryId?: string;
  accountId?: string;
  tagIds?: string[];
  amount?: number;
  location?: string;
  notes?: string;
  confidence: number;
  usageCount: number;
  lastUsedAt: Date;
}

interface TransactionSuggestionsProps {
  description: string;
  onSelectSuggestion: (suggestion: TransactionSuggestion) => void;
  onClose?: () => void;
  categories?: any[];
  accounts?: any[];
}

export function TransactionSuggestions({
  description,
  onSelectSuggestion,
  onClose,
  categories = [],
  accounts = [],
}: TransactionSuggestionsProps) {
  const [suggestions, setSuggestions] = useState<TransactionSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Debounce the description input to avoid too many API calls
  const debouncedDescription = useDebounce(description, 300);

  useEffect(() => {
    const fetchSuggestions = async () => {
      if (!debouncedDescription || debouncedDescription.length < 2) {
        setSuggestions([]);
        return;
      }

      setIsLoading(true);
      try {
        const response = await transactionsApi.getSuggestions(debouncedDescription, 5);
        setSuggestions(response || []);
        setSelectedIndex(0);
      } catch (error) {
        console.error('Failed to fetch suggestions:', error);
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSuggestions();
  }, [debouncedDescription]);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (suggestions.length === 0) return;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) => (prev + 1) % suggestions.length);
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length);
          break;
        case 'Enter':
          if (suggestions[selectedIndex]) {
            e.preventDefault();
            handleSelectSuggestion(suggestions[selectedIndex]);
          }
          break;
        case 'Escape':
          e.preventDefault();
          onClose?.();
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [suggestions, selectedIndex, onClose]);

  const handleSelectSuggestion = async (suggestion: TransactionSuggestion) => {
    try {
      // Mark pattern as used
      await transactionsApi.markPatternUsed(suggestion.patternId);
    } catch (error) {
      console.error('Failed to mark pattern as used:', error);
    }

    onSelectSuggestion(suggestion);
    onClose?.();
  };

  const getCategoryName = (categoryId?: string) => {
    if (!categoryId) return 'Uncategorized';
    const category = categories.find((c) => c.id === categoryId);
    return category?.name || 'Unknown';
  };

  const getAccountName = (accountId?: string) => {
    if (!accountId) return '';
    const account = accounts.find((a) => a.id === accountId);
    return account?.name || '';
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return 'text-success bg-success/10';
    if (confidence >= 60) return 'text-primary bg-primary/10';
    return 'text-muted-foreground bg-muted';
  };

  if (!suggestions.length && !isLoading) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className="absolute z-50 w-full mt-1 bg-card border border-border rounded-lg shadow-card-hover max-h-80 overflow-y-auto"
    >
      {isLoading && (
        <div className="p-4 text-center text-sm text-muted-foreground">
          <div className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-border"></div>
          <span className="ml-2">Finding suggestions...</span>
        </div>
      )}

      {!isLoading && suggestions.length > 0 && (
        <>
          <div className="sticky top-0 bg-muted px-4 py-2 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Lightbulb className="h-4 w-4" />
              <span>Suggestions based on your history</span>
            </div>
            {onClose && (
              <Button
                onClick={onClose}
                variant="ghost"
                size="icon"
                aria-label="Close suggestions"
                className="h-6 w-6"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>

          <div className="py-1">
            {suggestions.map((suggestion, index) => (
              <Button
                key={suggestion.patternId}
                onClick={() => handleSelectSuggestion(suggestion)}
                variant="ghost"
                className={`w-full px-4 py-3 text-left transition-colors ${
                  index === selectedIndex
                    ? 'bg-primary/10 border-l-4 border-primary/20'
                    : 'hover:bg-muted border-l-4 border-transparent'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-foreground truncate">
                        {suggestion.merchantName || suggestion.description}
                      </p>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${getConfidenceColor(
                          suggestion.confidence,
                        )}`}
                      >
                        {suggestion.confidence}%
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      {suggestion.categoryId && (
                        <span className="flex items-center gap-1">
                          <span className="font-medium">Category:</span>
                          {getCategoryName(suggestion.categoryId)}
                        </span>
                      )}

                      {suggestion.amount && (
                        <span className="flex items-center gap-1">
                          <TrendingUp className="h-3 w-3" />
                          <span className="font-semibold text-foreground">
                            ${suggestion.amount.toFixed(2)}
                          </span>
                        </span>
                      )}

                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Used {suggestion.usageCount} time{suggestion.usageCount > 1 ? 's' : ''}
                      </span>
                    </div>

                    {suggestion.accountId && (
                      <div className="text-xs text-muted-foreground mt-1">
                        Account: {getAccountName(suggestion.accountId)}
                      </div>
                    )}
                  </div>

                  <div className="flex-shrink-0">
                    <span
                      className={`inline-block px-2 py-1 text-xs font-medium rounded ${
                        suggestion.type === 'income'
                          ? 'bg-success/10 text-success'
                          : suggestion.type === 'expense'
                            ? 'bg-destructive/10 text-destructive'
                            : 'bg-primary/10 text-primary'
                      }`}
                    >
                      {suggestion.type}
                    </span>
                  </div>
                </div>
              </Button>
            ))}
          </div>

          <div className="sticky bottom-0 bg-muted px-4 py-2 border-t border-border text-xs text-muted-foreground">
            Use ↑↓ to navigate, Enter to select, Esc to close
          </div>
        </>
      )}
    </div>
  );
}
