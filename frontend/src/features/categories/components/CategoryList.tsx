import { useMemo, useState } from 'react';
import * as LucideIcons from 'lucide-react';
import {
  Edit,
  Trash2,
  ChevronRight,
  Tag,
  TrendingUp,
  TrendingDown,
  ArrowLeftRight,
  Search,
  UnfoldVertical,
  UnfoldHorizontal,
} from 'lucide-react';
import { Badge } from '@/design-system';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useCurrency } from '@/hooks/useCurrency';

export interface CategorySpendStat {
  categoryId: string | null;
  categoryName?: string;
  amount: number;
  percentage: number;
  transactionCount?: number;
  count?: number;
}

const SECTION_META: Record<string, { label: string; icon: typeof TrendingUp; color: string }> = {
  income: { label: 'Income', icon: TrendingUp, color: 'hsl(var(--success))' },
  expense: { label: 'Expense', icon: TrendingDown, color: 'hsl(var(--destructive))' },
  both: { label: 'Income & Expense', icon: ArrowLeftRight, color: 'hsl(var(--primary))' },
};

function DynamicIcon({ name, className }: { name?: string | null; className?: string }) {
  const Icon = name ? (LucideIcons as Record<string, any>)[name] : undefined;
  return Icon ? <Icon className={className} /> : <Tag className={className} />;
}

type ByParent = Map<string, any[]>;

function subtreeMatches(category: any, byParent: ByParent, term: string): boolean {
  if (!term) return true;
  if (category.name.toLowerCase().includes(term)) return true;
  return (byParent.get(category.id) || []).some((child) => subtreeMatches(child, byParent, term));
}

interface SharedRowProps {
  byParent: ByParent;
  statsByCategoryId: Map<string, CategorySpendStat>;
  isSearching: boolean;
  collapsedIds: Set<string>;
  toggleCollapse: (id: string) => void;
  onEdit: (category: any) => void;
  onDelete: (id: string, name: string) => void;
  onOpen: (id: string) => void;
  format: (amount: number) => string;
  term: string;
}

interface CategoryChildRowProps extends SharedRowProps {
  category: any;
  depth: number;
}

function CategoryChildRow({
  category,
  depth,
  byParent,
  statsByCategoryId,
  isSearching,
  collapsedIds,
  toggleCollapse,
  onEdit,
  onDelete,
  onOpen,
  format,
  term,
}: CategoryChildRowProps) {
  const children = byParent.get(category.id) || [];
  const hasChildren = children.length > 0;
  const isCollapsed = !isSearching && collapsedIds.has(category.id);
  const stat = statsByCategoryId.get(category.id);
  const transactionCount = stat?.transactionCount ?? stat?.count ?? 0;
  const matched = subtreeMatches(category, byParent, term);

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpen(category.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onOpen(category.id);
        }}
        className={cn(
          'group flex cursor-pointer items-center gap-2 rounded-md py-1.5 pr-1 transition-colors hover:bg-accent/50',
          !matched && 'opacity-40',
        )}
        style={{ paddingLeft: `${(depth - 1) * 16}px` }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleCollapse(category.id);
            }}
            className="flex h-4 w-4 flex-shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label={isCollapsed ? 'Expand sub-categories' : 'Collapse sub-categories'}
          >
            <ChevronRight
              className={cn('h-3 w-3 transition-transform', !isCollapsed && 'rotate-90')}
            />
          </button>
        ) : (
          <span className="w-4 flex-shrink-0" />
        )}

        <div
          className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md"
          style={{
            backgroundColor: `color-mix(in srgb, ${category.color || 'hsl(var(--primary))'} 16%, transparent)`,
            color: category.color || 'hsl(var(--primary))',
          }}
        >
          <DynamicIcon name={category.icon} className="h-3 w-3" />
        </div>

        <span className="min-w-0 flex-1 truncate text-xs font-medium text-foreground">
          {category.name}
        </span>

        {stat && (
          <span className="flex-shrink-0 whitespace-nowrap text-[11px] text-muted-foreground">
            {transactionCount} txn · {stat.percentage.toFixed(1)}%
          </span>
        )}
        {stat && stat.amount > 0 && (
          <span className="flex-shrink-0 whitespace-nowrap font-mono text-[11px] font-semibold text-foreground">
            {format(stat.amount)}
          </span>
        )}

        {!category.isReadOnly && (
          <div className="hidden flex-shrink-0 items-center gap-0.5 group-hover:flex">
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              aria-label="Edit category"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(category);
              }}
            >
              <Edit className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-destructive hover:text-destructive"
              aria-label="Delete category"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(category.id, category.name);
              }}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        )}
      </div>

      {hasChildren &&
        !isCollapsed &&
        children.map((child) => (
          <CategoryChildRow
            key={child.id}
            category={child}
            depth={depth + 1}
            byParent={byParent}
            statsByCategoryId={statsByCategoryId}
            isSearching={isSearching}
            collapsedIds={collapsedIds}
            toggleCollapse={toggleCollapse}
            onEdit={onEdit}
            onDelete={onDelete}
            onOpen={onOpen}
            format={format}
            term={term}
          />
        ))}
    </div>
  );
}

interface CategoryCardProps extends SharedRowProps {
  category: any;
}

function CategoryCard({
  category,
  byParent,
  statsByCategoryId,
  isSearching,
  collapsedIds,
  toggleCollapse,
  onEdit,
  onDelete,
  onOpen,
  format,
  term,
}: CategoryCardProps) {
  const children = byParent.get(category.id) || [];
  const hasChildren = children.length > 0;
  const isCollapsed = !isSearching && collapsedIds.has(category.id);
  const stat = statsByCategoryId.get(category.id);
  const transactionCount = stat?.transactionCount ?? stat?.count ?? 0;
  const matched = subtreeMatches(category, byParent, term);

  return (
    <div
      className={cn(
        'group flex flex-col gap-1 rounded-xl border border-border bg-card p-3 shadow-sm transition-all hover:border-primary/40 hover:shadow-md',
        !matched && 'opacity-40',
      )}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpen(category.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onOpen(category.id);
        }}
        className="flex cursor-pointer items-center gap-2.5"
      >
        <div
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg"
          style={{
            backgroundColor: `color-mix(in srgb, ${category.color || 'hsl(var(--primary))'} 16%, transparent)`,
            color: category.color || 'hsl(var(--primary))',
          }}
        >
          <DynamicIcon name={category.icon} className="h-4 w-4" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-semibold text-foreground">
              {category.name}
            </span>
            {category.isReadOnly && (
              <Badge variant="muted" className="flex-shrink-0">
                Default
              </Badge>
            )}
          </div>
          <span className="block truncate text-xs text-muted-foreground">
            {stat
              ? `${transactionCount} txn${transactionCount === 1 ? '' : 's'} · ${stat.percentage.toFixed(1)}%`
              : hasChildren
                ? `${children.length} sub-categor${children.length === 1 ? 'y' : 'ies'}`
                : 'No spend this month'}
          </span>
        </div>

        {stat && stat.amount > 0 && (
          <span className="flex-shrink-0 whitespace-nowrap font-mono text-xs font-semibold text-foreground">
            {format(stat.amount)}
          </span>
        )}

        {!category.isReadOnly && (
          <div className="hidden flex-shrink-0 items-center gap-0.5 group-hover:flex">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              aria-label="Edit category"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(category);
              }}
            >
              <Edit className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-destructive hover:text-destructive"
              aria-label="Delete category"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(category.id, category.name);
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}

        {hasChildren && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleCollapse(category.id);
            }}
            className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label={isCollapsed ? 'Expand sub-categories' : 'Collapse sub-categories'}
          >
            <ChevronRight
              className={cn('h-4 w-4 transition-transform', !isCollapsed && 'rotate-90')}
            />
          </button>
        )}
      </div>

      {hasChildren && !isCollapsed && (
        <div className="mt-1 ml-1 space-y-0.5 border-l border-border pl-2.5">
          {children.map((child) => (
            <CategoryChildRow
              key={child.id}
              category={child}
              depth={1}
              byParent={byParent}
              statsByCategoryId={statsByCategoryId}
              isSearching={isSearching}
              collapsedIds={collapsedIds}
              toggleCollapse={toggleCollapse}
              onEdit={onEdit}
              onDelete={onDelete}
              onOpen={onOpen}
              format={format}
              term={term}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface CategoryListProps {
  categories: any[];
  onEdit: (category: any) => void;
  onDelete: (id: string, name: string) => void;
  onOpen: (id: string) => void;
  spendStats?: CategorySpendStat[];
}

export default function CategoryList({
  categories,
  onEdit,
  onDelete,
  onOpen,
  spendStats,
}: CategoryListProps) {
  const { format } = useCurrency();
  const [search, setSearch] = useState('');
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());

  const statsByCategoryId = useMemo(() => {
    const map = new Map<string, CategorySpendStat>();
    (spendStats || []).forEach((s) => {
      if (s.categoryId) map.set(s.categoryId, s);
    });
    return map;
  }, [spendStats]);

  const parentIds = useMemo(() => {
    const ids = new Set<string>();
    categories.forEach((c) => {
      if (c.parentId) ids.add(c.parentId);
    });
    return ids;
  }, [categories]);

  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allCollapsed = parentIds.size > 0 && parentIds.size === collapsedIds.size;

  const toggleCollapseAll = () => {
    setCollapsedIds(allCollapsed ? new Set() : new Set(parentIds));
  };

  const term = search.trim().toLowerCase();
  const isSearching = term.length > 0;

  const sections = useMemo(() => {
    return (Object.keys(SECTION_META) as Array<keyof typeof SECTION_META>)
      .map((type) => {
        const inSection = categories.filter((c) => c.type === type);
        if (inSection.length === 0) return null;

        const byParent: ByParent = new Map();
        inSection.forEach((c) => {
          const key = c.parentId || 'root';
          if (!byParent.has(key)) byParent.set(key, []);
          byParent.get(key)!.push(c);
        });

        const topLevel = byParent.get('root') || [];
        const totalAmount =
          type === 'expense'
            ? inSection.reduce((sum, c) => sum + (statsByCategoryId.get(c.id)?.amount || 0), 0)
            : undefined;

        return { type, meta: SECTION_META[type], byParent, topLevel, totalAmount };
      })
      .filter((s): s is NonNullable<typeof s> => s !== null);
  }, [categories, statsByCategoryId]);

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter categories..."
            className="w-44 rounded-lg border border-border bg-muted/50 py-1.5 pl-7 pr-2.5 text-xs text-foreground transition-colors focus:border-primary/40 focus:bg-card focus:outline-none sm:w-56"
          />
        </div>
        <button
          type="button"
          onClick={toggleCollapseAll}
          disabled={parentIds.size === 0}
          className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
        >
          {allCollapsed ? (
            <UnfoldHorizontal className="h-3.5 w-3.5 text-primary" />
          ) : (
            <UnfoldVertical className="h-3.5 w-3.5 text-primary" />
          )}
          {allCollapsed ? 'Expand All' : 'Collapse All'}
        </button>
      </div>

      {sections.map(({ type, meta, byParent, topLevel, totalAmount }) => {
        const Icon = meta.icon;
        return (
          <div key={type}>
            <div className="mb-3 flex items-center gap-2">
              <span
                className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md"
                style={{ backgroundColor: meta.color, color: 'hsl(var(--primary-foreground))' }}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-bold uppercase tracking-wide text-foreground">
                {meta.label}
              </span>
              <span className="text-xs text-muted-foreground">
                · {topLevel.length} {topLevel.length === 1 ? 'category' : 'categories'}
              </span>
              {typeof totalAmount === 'number' && totalAmount > 0 && (
                <span
                  className="ml-auto font-mono text-xs font-semibold"
                  style={{ color: meta.color }}
                >
                  {format(totalAmount)} this month
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {topLevel.map((category) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  byParent={byParent}
                  statsByCategoryId={statsByCategoryId}
                  isSearching={isSearching}
                  collapsedIds={collapsedIds}
                  toggleCollapse={toggleCollapse}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onOpen={onOpen}
                  format={format}
                  term={term}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
