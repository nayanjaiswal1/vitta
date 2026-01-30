import { useState, useEffect, useRef } from 'react';
import { Search, User, Mail, Check, AlertCircle, UserPlus, Loader2 } from 'lucide-react';
import { userSearchService, UserSearchResult } from '@services/userSearch.service';
import { useDebounce } from '@hooks/useDebounce';
import { cn } from '@/lib/utils';

interface UserSearchDropdownProps {
  value?: UserSearchResult | null;
  onChange: (value: UserSearchResult | null) => void;
  placeholder?: string;
  context?: 'lend-borrow' | 'group' | 'split';
  disabled?: boolean;
  error?: string;
}

export function UserSearchDropdown({
  value,
  onChange,
  placeholder = 'Search by name, email, or phone...',
  disabled = false,
  error,
}: UserSearchDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<UserSearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchType, setSearchType] = useState<'email' | 'phone' | 'name'>('email');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  // Auto-detect search type
  useEffect(() => {
    if (debouncedSearchTerm.length < 3) return;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;

    if (emailRegex.test(debouncedSearchTerm)) {
      setSearchType('email');
    } else if (phoneRegex.test(debouncedSearchTerm.replace(/\s/g, ''))) {
      setSearchType('phone');
    } else {
      setSearchType('name');
    }
  }, [debouncedSearchTerm]);

  // Perform search
  useEffect(() => {
    const performSearch = async () => {
      if (debouncedSearchTerm.length < 3) {
        setSearchResults([]);
        return;
      }

      setIsLoading(true);
      try {
        const results = await userSearchService.search(debouncedSearchTerm, searchType);
        setSearchResults(results);
      } catch (error) {
        console.error('Search error:', error);
        setSearchResults([]);
      } finally {
        setIsLoading(false);
      }
    };

    performSearch();
  }, [debouncedSearchTerm, searchType]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setIsOpen(true);
  };

  const handleSelect = (result: UserSearchResult) => {
    onChange(result);
    setSearchTerm(result.user ? `${result.user.firstName} ${result.user.lastName}` : searchTerm);
    setIsOpen(false);
  };

  const getStatusBadge = (status: UserSearchResult['status']) => {
    switch (status) {
      case 'EXISTING_FRIEND':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
            <Check className="h-3 w-3" />
            Friend
          </span>
        );
      case 'USER_EXISTS_NOT_FRIEND':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-warning/10 px-2 py-0.5 text-xs font-medium text-warning">
            <UserPlus className="h-3 w-3" />
            Send Request
          </span>
        );
      case 'USER_INACTIVE':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
            <AlertCircle className="h-3 w-3" />
            Inactive
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
            <Mail className="h-3 w-3" />
            Invite
          </span>
        );
    }
  };

  const renderSearchResult = (result: UserSearchResult) => {
    return (
      <button
        key={result.user?.id || result.user?.email || searchTerm}
        type="button"
        onClick={() => handleSelect(result)}
        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-accent/50 focus:bg-accent/50 focus:outline-none transition-colors"
      >
        {/* Avatar */}
        <div className="flex-shrink-0">
          {result.user?.photo ? (
            <img
              src={result.user.photo}
              alt={result.user.firstName}
              className="h-10 w-10 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
              <User className="h-5 w-5 text-muted-foreground" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          {result.user ? (
            <>
              <p className="truncate font-medium text-foreground">
                {result.user.firstName} {result.user.lastName}
              </p>
              <p className="truncate text-sm text-muted-foreground">{result.user.email}</p>
              {result.sharedHistory && result.sharedHistory.totalExpenses > 0 && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {result.sharedHistory.totalExpenses} shared expenses ($
                  {result.sharedHistory.totalAmount.toFixed(2)})
                </p>
              )}
            </>
          ) : (
            <>
              <p className="truncate font-medium text-foreground">{searchTerm}</p>
              <p className="text-sm text-muted-foreground">Not found - Send invitation</p>
            </>
          )}
        </div>

        {/* Badge */}
        <div className="flex-shrink-0">{getStatusBadge(result.status)}</div>
      </button>
    );
  };

  return (
    <div ref={dropdownRef} className="relative">
      {/* Input */}
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
          <Search className="h-5 w-5 text-muted-foreground" />
        </div>
        <input
          type="text"
          value={value?.user ? `${value.user.firstName} ${value.user.lastName}` : searchTerm}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          disabled={disabled}
          className={cn(
            'block w-full rounded-lg border border-border bg-background py-2 pl-10 pr-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring',
            error && 'border-destructive focus:border-destructive focus:ring-destructive',
            disabled && 'cursor-not-allowed bg-muted text-muted-foreground',
          )}
        />
        {isLoading && (
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        )}
      </div>

      {/* Error message */}
      {error && <p className="mt-1 text-sm text-destructive">{error}</p>}

      {/* Dropdown */}
      {isOpen && searchTerm.length >= 3 && (
        <div className="absolute z-10 mt-1 w-full rounded-lg border border-border bg-card shadow-lg">
          <div className="max-h-60 overflow-auto">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                <span className="ml-2 text-sm text-muted-foreground">Searching...</span>
              </div>
            ) : searchResults.length > 0 ? (
              <div className="divide-y divide-border">
                {searchResults.map((result) => renderSearchResult(result))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 px-4">
                <User className="h-12 w-12 text-muted-foreground" />
                <p className="mt-2 text-sm font-medium text-foreground">No users found</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  We'll send an invitation to <strong>{searchTerm}</strong>
                </p>
                <button
                  type="button"
                  onClick={() =>
                    handleSelect({
                      status: 'USER_NOT_FOUND_INVITED',
                      canAddDirectly: false,
                      canAddAsPlaceholder: true,
                    })
                  }
                  className="mt-3 inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  <Mail className="h-4 w-4" />
                  Send Invitation
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Helper text */}
      {!error && (
        <p className="mt-1 text-xs text-muted-foreground">
          Search by name, email, or phone number (min 3 characters)
        </p>
      )}
    </div>
  );
}
