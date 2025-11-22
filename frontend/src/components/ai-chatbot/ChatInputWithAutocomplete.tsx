import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { categoriesApi, tagsApi, groupsApi } from '@services/api';
import { Hash, AtSign, Users } from 'lucide-react';

interface AutocompleteOption {
    id: string;
    name: string;
    type: 'category' | 'tag' | 'group' | 'person';
    icon?: string;
    color?: string;
}

interface ChatInputWithAutocompleteProps {
    value: string;
    onChange: (value: string) => void;
    onSubmit: () => void;
    placeholder?: string;
    disabled?: boolean;
    className?: string;
}

export default function ChatInputWithAutocomplete({
    value,
    onChange,
    onSubmit,
    placeholder = 'Type a message...',
    disabled = false,
    className = '',
}: ChatInputWithAutocompleteProps) {
    const [showAutocomplete, setShowAutocomplete] = useState(false);
    const [autocompleteType, setAutocompleteType] = useState<'hash' | 'mention' | null>(null);
    const [autocompleteQuery, setAutocompleteQuery] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [cursorPosition, setCursorPosition] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const autocompleteRef = useRef<HTMLDivElement>(null);

    // Fetch data for autocomplete - always enabled
    const { data: categories } = useQuery({
        queryKey: ['categories'],
        queryFn: categoriesApi.getAll,
        staleTime: 5 * 60 * 1000,
    });

    const { data: tags } = useQuery({
        queryKey: ['tags'],
        queryFn: tagsApi.getAll,
        staleTime: 5 * 60 * 1000,
    });

    const { data: groups } = useQuery({
        queryKey: ['groups'],
        queryFn: groupsApi.getAll,
        staleTime: 5 * 60 * 1000,
    });

    // Debug logging
    useEffect(() => {
        console.log('Autocomplete data:', {
            categories: categories?.data?.length || 0,
            tags: tags?.data?.length || 0,
            groups: groups?.data?.length || 0,
            showAutocomplete,
            autocompleteType,
            query: autocompleteQuery,
        });
    }, [categories, tags, groups, showAutocomplete, autocompleteType, autocompleteQuery]);

    // Parse autocomplete options
    const getAutocompleteOptions = (): AutocompleteOption[] => {
        if (!autocompleteType) return [];

        let options: AutocompleteOption[] = [];

        if (autocompleteType === 'hash') {
            // Add categories
            if (categories?.data && Array.isArray(categories.data)) {
                options = [
                    ...options,
                    ...categories.data.map((cat: any) => ({
                        id: cat.id,
                        name: cat.name,
                        type: 'category' as const,
                        icon: cat.icon,
                        color: cat.color,
                    })),
                ];
            }

            // Add tags
            if (tags?.data && Array.isArray(tags.data)) {
                options = [
                    ...options,
                    ...tags.data.map((tag: any) => ({
                        id: tag.id,
                        name: tag.name,
                        type: 'tag' as const,
                        color: tag.color,
                    })),
                ];
            }
        } else if (autocompleteType === 'mention') {
            // Add groups
            if (groups?.data && Array.isArray(groups.data)) {
                options = [
                    ...options,
                    ...groups.data.map((group: any) => ({
                        id: group.id,
                        name: group.name,
                        type: 'group' as const,
                    })),
                ];
            }
        }

        // Filter by query
        if (autocompleteQuery) {
            options = options.filter((opt) =>
                opt.name.toLowerCase().includes(autocompleteQuery.toLowerCase())
            );
        }

        console.log('Autocomplete options:', options.length);
        return options.slice(0, 10);
    };

    const autocompleteOptions = getAutocompleteOptions();

    // Detect @ or # and show autocomplete
    useEffect(() => {
        const cursorPos = inputRef.current?.selectionStart || 0;
        setCursorPosition(cursorPos);

        const textBeforeCursor = value.substring(0, cursorPos);
        const lastWord = textBeforeCursor.split(/\s/).pop() || '';

        console.log('Cursor check:', { lastWord, cursorPos });

        if (lastWord.startsWith('#')) {
            console.log('Hash detected!');
            setAutocompleteType('hash');
            setAutocompleteQuery(lastWord.substring(1));
            setShowAutocomplete(true);
            setSelectedIndex(0);
        } else if (lastWord.startsWith('@')) {
            console.log('Mention detected!');
            setAutocompleteType('mention');
            setAutocompleteQuery(lastWord.substring(1));
            setShowAutocomplete(true);
            setSelectedIndex(0);
        } else {
            setShowAutocomplete(false);
            setAutocompleteType(null);
            setAutocompleteQuery('');
        }
    }, [value]);

    const selectOption = (option: AutocompleteOption) => {
        if (!autocompleteType) return;

        const cursorPos = inputRef.current?.selectionStart || 0;
        const textBeforeCursor = value.substring(0, cursorPos);
        const textAfterCursor = value.substring(cursorPos);

        const words = textBeforeCursor.split(/\s/);
        const lastWord = words.pop() || '';
        const prefix = words.join(' ') + (words.length > 0 ? ' ' : '');

        const symbol = autocompleteType === 'hash' ? '#' : '@';
        const newText = prefix + symbol + option.name + ' ' + textAfterCursor;

        onChange(newText);
        setShowAutocomplete(false);

        setTimeout(() => {
            if (inputRef.current) {
                const newCursorPos = (prefix + symbol + option.name + ' ').length;
                inputRef.current.focus();
                inputRef.current.setSelectionRange(newCursorPos, newCursorPos);
            }
        }, 0);
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (!showAutocomplete || autocompleteOptions.length === 0) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                onSubmit();
            }
            return;
        }

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                setSelectedIndex((prev) =>
                    prev < autocompleteOptions.length - 1 ? prev + 1 : prev
                );
                break;
            case 'ArrowUp':
                e.preventDefault();
                setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
                break;
            case 'Enter':
            case 'Tab':
                e.preventDefault();
                if (autocompleteOptions[selectedIndex]) {
                    selectOption(autocompleteOptions[selectedIndex]);
                }
                break;
            case 'Escape':
                e.preventDefault();
                setShowAutocomplete(false);
                break;
        }
    };

    useEffect(() => {
        if (autocompleteRef.current && showAutocomplete) {
            const selectedElement = autocompleteRef.current.children[selectedIndex] as HTMLElement;
            selectedElement?.scrollIntoView({ block: 'nearest' });
        }
    }, [selectedIndex, showAutocomplete]);

    const getOptionIcon = (type: string) => {
        switch (type) {
            case 'category':
                return <Hash className="h-4 w-4" />;
            case 'tag':
                return <Hash className="h-4 w-4" />;
            case 'group':
                return <Users className="h-4 w-4" />;
            case 'person':
                return <AtSign className="h-4 w-4" />;
            default:
                return null;
        }
    };

    const getTypeBadge = (type: string) => {
        const badges = {
            category: { label: 'Category', color: 'bg-blue-100 text-blue-700' },
            tag: { label: 'Tag', color: 'bg-purple-100 text-purple-700' },
            group: { label: 'Group', color: 'bg-green-100 text-green-700' },
            person: { label: 'Person', color: 'bg-orange-100 text-orange-700' },
        };
        const badge = badges[type as keyof typeof badges];
        return (
            <span className={`text-xs px-2 py-0.5 rounded-full ${badge.color}`}>
                {badge.label}
            </span>
        );
    };

    return (
        <div className="relative w-full">
            <input
                ref={inputRef}
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                disabled={disabled}
                className={className}
                autoComplete="off"
            />

            {/* Autocomplete Dropdown */}
            {showAutocomplete && autocompleteOptions.length > 0 && (
                <div
                    ref={autocompleteRef}
                    className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-gray-300 rounded-lg shadow-lg max-h-64 overflow-y-auto z-[9999]"
                >
                    <div className="p-2 border-b border-gray-200 bg-gray-50 sticky top-0">
                        <p className="text-xs text-gray-600 flex items-center gap-2">
                            {autocompleteType === 'hash' ? (
                                <>
                                    <Hash className="h-3 w-3" />
                                    <span>Select category or tag</span>
                                </>
                            ) : (
                                <>
                                    <AtSign className="h-3 w-3" />
                                    <span>Select group</span>
                                </>
                            )}
                        </p>
                    </div>

                    <div>
                        {autocompleteOptions.map((option, index) => (
                            <button
                                key={option.id}
                                type="button"
                                onClick={() => selectOption(option)}
                                onMouseEnter={() => setSelectedIndex(index)}
                                className={`w-full px-3 py-2 text-left hover:bg-gray-100 flex items-center justify-between gap-2 transition-colors ${index === selectedIndex ? 'bg-blue-50 border-l-2 border-blue-500' : 'border-l-2 border-transparent'
                                    }`}
                            >
                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                    <div className="flex-shrink-0 text-gray-500">
                                        {getOptionIcon(option.type)}
                                    </div>
                                    <span
                                        className="font-medium truncate text-sm"
                                        style={{ color: option.color || undefined }}
                                    >
                                        {option.name}
                                    </span>
                                </div>
                                <div className="flex-shrink-0">
                                    {getTypeBadge(option.type)}
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
