import { useState, useRef, useEffect } from 'react';
import { Search, Sparkles } from 'lucide-react';

interface Category {
  id: string;
  name: string;
  icon?: string;
  type: string;
  color?: string;
}

interface CategorySearchProps {
  categories: Category[];
  onAddCategory: (categoryId: string) => void;
  onOpenAI: () => void;
  totalBudget: number;
  symbol: () => string;
}

export function CategorySearch({
  categories,
  onAddCategory,
  onOpenAI,
  totalBudget,
  symbol,
}: CategorySearchProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const filteredCategories = searchTerm
    ? categories.filter((c) => c.name.toLowerCase().includes(searchTerm.toLowerCase())).slice(0, 8)
    : [];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (categoryId: string) => {
    onAddCategory(categoryId);
    setSearchTerm('');
    setShowDropdown(false);
  };

  return (
    <div className="bg-card border-b border-border">
      <div className="max-w-6xl mx-auto px-6 md:px-8 py-4">
        <div className="flex items-center gap-4">
          <button
            onClick={onOpenAI}
            className="group relative overflow-hidden px-4 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg font-medium shadow-lg shadow-purple-500/25 hover:shadow-xl hover:shadow-purple-500/40 transition-all duration-300"
          >
            <div className="relative flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              <span className="text-sm">Generate with AI</span>
            </div>
          </button>

          <div className="flex-1 relative" ref={searchRef}>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search categories..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setShowDropdown(true);
                }}
                onFocus={() => setShowDropdown(true)}
                aria-label="Search categories"
                className="w-full pl-11 pr-4 py-3 bg-muted border border-input rounded-lg text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:bg-background transition-all"
              />
            </div>

            {showDropdown && filteredCategories.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-popover rounded-lg shadow-2xl border border-border overflow-hidden z-50">
                {filteredCategories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => handleSelect(cat.id)}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted transition-colors text-left"
                  >
                    {cat.icon && (
                      <div
                        className="flex items-center justify-center w-10 h-10 rounded-lg"
                        style={{ backgroundColor: cat.color + '20' }}
                      >
                        <span className="text-xl">{cat.icon}</span>
                      </div>
                    )}
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">{cat.name}</p>
                      <p className="text-xs text-muted-foreground capitalize">{cat.type}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {totalBudget > 0 && (
            <div
              className="px-4 py-3 bg-primary/10 border border-primary/20 rounded-lg"
              role="status"
              aria-live="polite"
            >
              <div className="flex items-baseline gap-2">
                <span className="text-xs font-medium text-primary">Total</span>
                <span className="text-2xl font-semibold text-primary font-mono tabular-nums">
                  {symbol()}
                  {totalBudget.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
