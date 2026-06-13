import { useState, useRef, useEffect } from 'react';
import { Search, Sparkles } from 'lucide-react';
import type { Category } from '@/types/entities';
import { Button } from '@/components/ui/button';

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
    <div className="px-6 md:px-8 py-2">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row items-center gap-4 bg-card/40 backdrop-blur-md p-2 rounded-2xl border border-white/20 border-white/10 shadow-lg shadow-black/5">
          <Button
            onClick={onOpenAI}
            size="sm"
            className="w-full md:w-auto overflow-hidden px-5 py-3.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:via-purple-600 hover:to-pink-600 text-white rounded-xl font-medium shadow-md shadow-purple-500/20 hover:shadow-xl hover:shadow-purple-500/30 hover:-translate-y-0.5 transition-all duration-300"
          >
            <div className="flex items-center justify-center gap-2">
              <Sparkles className="h-4 w-4 animate-pulse" />
              <span className="tracking-wide">AI Generate</span>
            </div>
          </Button>

          <div className="flex-1 w-full relative" ref={searchRef}>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-muted-foreground group-focus-within:text-primary transition-colors duration-300" />
              </div>
              <input
                type="text"
                placeholder="Search to add categories manually..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setShowDropdown(true);
                }}
                onFocus={() => setShowDropdown(true)}
                aria-label="Search categories"
                className="w-full pl-12 pr-4 py-3.5 bg-background/50 border-0 shadow-inner rounded-xl text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background transition-all duration-300"
              />
            </div>

            {showDropdown && filteredCategories.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-popover rounded-lg shadow-2xl border border-border overflow-hidden z-50">
                {filteredCategories.map((cat) => (
                  <Button
                    key={cat.id}
                    variant="ghost"
                    onClick={() => handleSelect(cat.id)}
                    className="w-full flex items-center gap-3 px-4 py-3 h-auto justify-start text-left"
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
                  </Button>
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
