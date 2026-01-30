import { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { groupsApi } from '@services/api';
import { userApi } from '@services/user.api';
import { Users, Hash } from 'lucide-react';
import { Group } from '@/types';

interface MentionAutocompleteProps {
  input: string;
  cursorPosition: number;
  onSelect: (replacement: string, type: 'mention' | 'hashtag') => void;
  visible: boolean;
}

interface Suggestion {
  id: string;
  name: string;
  type: 'user' | 'group' | 'tag';
  icon?: string;
}

export default function MentionAutocomplete({
  input,
  cursorPosition,
  onSelect,
  visible,
}: MentionAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [trigger, setTrigger] = useState<'@' | '#' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const autocompleteRef = useRef<HTMLDivElement>(null);

  // Fetch users for @ mentions
  const { data: users } = useQuery({
    queryKey: ['user-search', searchQuery],
    queryFn: () => userApi.search({ query: searchQuery, limit: 10 }),
    enabled: trigger === '@' && searchQuery.length >= 1,
  });

  // Fetch groups for @ mentions
  const { data: groups } = useQuery({
    queryKey: ['groups-for-mentions'],
    queryFn: groupsApi.getAll,
    enabled: trigger === '@',
  });

  // Common tags for # mentions
  const commonTags = [
    { id: 'food', name: 'Food', type: 'tag' as const },
    { id: 'transport', name: 'Transport', type: 'tag' as const },
    { id: 'shopping', name: 'Shopping', type: 'tag' as const },
    { id: 'entertainment', name: 'Entertainment', type: 'tag' as const },
    { id: 'utilities', name: 'Utilities', type: 'tag' as const },
    { id: 'groceries', name: 'Groceries', type: 'tag' as const },
    { id: 'health', name: 'Health', type: 'tag' as const },
    { id: 'education', name: 'Education', type: 'tag' as const },
  ];

  // Detect @ or # trigger
  useEffect(() => {
    if (!visible || !input) {
      setTrigger(null);
      setSuggestions([]);
      return;
    }

    // Find the trigger character before cursor
    const textBeforeCursor = input.slice(0, cursorPosition);
    const lastAtIndex = textBeforeCursor.lastIndexOf('@');
    const lastHashIndex = textBeforeCursor.lastIndexOf('#');
    const lastSpaceIndex = textBeforeCursor.lastIndexOf(' ');

    // Determine which trigger is active
    if (lastAtIndex > lastHashIndex && lastAtIndex > lastSpaceIndex) {
      setTrigger('@');
      setSearchQuery(textBeforeCursor.slice(lastAtIndex + 1));
    } else if (lastHashIndex > lastAtIndex && lastHashIndex > lastSpaceIndex) {
      setTrigger('#');
      setSearchQuery(textBeforeCursor.slice(lastHashIndex + 1));
    } else {
      setTrigger(null);
      setSuggestions([]);
    }
  }, [input, cursorPosition, visible]);

  // Build suggestions based on trigger
  useEffect(() => {
    if (!trigger) {
      setSuggestions([]);
      return;
    }

    const query = searchQuery.toLowerCase();
    let newSuggestions: Suggestion[] = [];

    if (trigger === '@') {
      // Add groups
      if (groups) {
        newSuggestions = groups
          .filter((group: Group) => group.name.toLowerCase().includes(query))
          .slice(0, 5)
          .map((group: Group) => ({
            id: group.id,
            name: group.name,
            type: 'group' as const,
          }));
      }

      // Add users (when implemented)
      // if (users?.data) {
      //   const userSuggestions = users.data
      //     .filter((user: any) => user.name.toLowerCase().includes(query))
      //     .slice(0, 3)
      //     .map((user: any) => ({
      //       id: user.id,
      //       name: user.name,
      //       type: 'user' as const,
      //     }));
      //   newSuggestions = [...newSuggestions, ...userSuggestions];
      // }
    } else if (trigger === '#') {
      newSuggestions = commonTags
        .filter((tag) => tag.name.toLowerCase().includes(query))
        .slice(0, 8);
    }

    setSuggestions(newSuggestions);
    setSelectedIndex(0);
  }, [trigger, searchQuery, groups, users, commonTags]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!trigger || suggestions.length === 0) return;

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
        case 'Tab':
          if (suggestions[selectedIndex]) {
            e.preventDefault();
            handleSelect(suggestions[selectedIndex]);
          }
          break;
        case 'Escape':
          setTrigger(null);
          setSuggestions([]);
          break;
      }
    },
    [trigger, suggestions, selectedIndex],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const handleSelect = (suggestion: Suggestion) => {
    const replacement = trigger === '@' ? `@${suggestion.name}` : `#${suggestion.name}`;
    onSelect(replacement, trigger === '@' ? 'mention' : 'hashtag');
    setTrigger(null);
    setSuggestions([]);
  };

  if (!trigger || suggestions.length === 0) {
    return null;
  }

  return (
    <div
      ref={autocompleteRef}
      className="absolute bottom-full left-0 right-0 mb-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg overflow-hidden max-h-48 overflow-y-auto"
    >
      <div className="p-2 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
        <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
          {trigger === '@' ? 'Mention people or groups' : 'Add tags'}
        </span>
      </div>

      {suggestions.map((suggestion, index) => (
        <button
          key={suggestion.id}
          onClick={() => handleSelect(suggestion)}
          className={`w-full px-3 py-2 text-left flex items-center gap-2 transition-colors ${
            index === selectedIndex
              ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
              : 'hover:bg-gray-50 dark:hover:bg-gray-700/50 text-gray-700 dark:text-gray-300'
          }`}
        >
          {trigger === '@' ? <Users className="w-4 h-4" /> : <Hash className="w-4 h-4" />}
          <span className="flex-1 font-medium">{suggestion.name}</span>
          {suggestion.type === 'group' && (
            <span className="text-xs px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
              Group
            </span>
          )}
          {suggestion.type === 'user' && (
            <span className="text-xs px-2 py-0.5 rounded bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400">
              User
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
