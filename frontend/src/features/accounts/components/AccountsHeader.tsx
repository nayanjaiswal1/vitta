import { Search, Filter, LayoutGrid, List, Plus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AccountsHeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  showFilters: boolean;
  onToggleFilters: () => void;
  viewMode: 'list' | 'grid';
  onViewModeChange: (mode: 'list' | 'grid') => void;
  onAddAccount: () => void;
  isFetching?: boolean;
}

export function AccountsHeader({
  searchQuery,
  onSearchChange,
  showFilters,
  onToggleFilters,
  viewMode,
  onViewModeChange,
  onAddAccount,
  isFetching,
}: AccountsHeaderProps) {
  return (
    <div className="flex items-center justify-between p-4 border-b border-border">
      <div className="flex items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search accounts..."
            className="w-64 pl-9 pr-4 py-2 bg-muted/10 border border-border rounded-lg text-sm text-muted-foreground focus:outline-none focus:ring-2 focus:ring-border transition-shadow"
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

        <div className="flex items-center p-1 bg-muted/10 rounded-lg border border-border">
          <Button
            type="button"
            variant={viewMode === 'list' ? 'secondary' : 'ghost'}
            size="icon"
            onClick={() => onViewModeChange('list')}
            className="h-7 w-7"
          >
            <List className="w-4 h-4" />
          </Button>
          <Button
            type="button"
            variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
            size="icon"
            onClick={() => onViewModeChange('grid')}
            className="h-7 w-7"
          >
            <LayoutGrid className="w-4 h-4" />
          </Button>
        </div>

        <Button
          type="button"
          variant="default"
          size="sm"
          onClick={onAddAccount}
        >
          <Plus className="w-4 h-4" />
          Add Account
        </Button>
      </div>
    </div>
  );
}
