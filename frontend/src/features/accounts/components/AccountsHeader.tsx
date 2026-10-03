import { Search, Filter, Plus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AccountsHeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  showFilters: boolean;
  onToggleFilters: () => void;
  onAddAccount: () => void;
  isFetching?: boolean;
}

export function AccountsHeader({
  searchQuery,
  onSearchChange,
  showFilters,
  onToggleFilters,
  onAddAccount,
  isFetching,
}: AccountsHeaderProps) {
  return (
    <div className="flex items-center justify-between p-4 border-b border-border">
      <div className="flex flex-1 items-center gap-3">
        <div className="relative w-full max-w-xl">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search accounts by name, bank, or type..."
            className="w-full pl-9 pr-4 py-2 bg-black/20 border border-border rounded-lg text-sm text-muted-foreground focus:outline-none focus:ring-2 focus:ring-border transition-shadow"
          />
        </div>
        {isFetching && <Loader2 className="w-4 h-4 text-muted-foreground animate-spin" />}
      </div>

      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant={showFilters ? 'secondary' : 'outline'}
          size="sm"
          onClick={onToggleFilters}
          className="flex items-center gap-2"
        >
          <Filter className="w-4 h-4" />
          Filter
        </Button>

        <Button
          type="button"
          size="sm"
          onClick={onAddAccount}
          className="bg-teal-300 text-black hover:bg-teal-200"
        >
          <Plus className="w-4 h-4" />
          Add Account
        </Button>
      </div>
    </div>
  );
}
