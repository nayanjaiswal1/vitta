import { useMemo, useState } from 'react';
import { ArrowRight, GitMerge } from 'lucide-react';
import { Button } from '@/components/ui/button';
import IconPickerPopover from './IconPickerPopover';
import { useMergeCategories, useUpdateCategory } from '../hooks/useCategoryMutations';

interface MergeIconsPanelProps {
  categories: any[];
}

export default function MergeIconsPanel({ categories }: MergeIconsPanelProps) {
  const mergeMutation = useMergeCategories();
  const updateCategory = useUpdateCategory();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [primaryId, setPrimaryId] = useState<string | null>(null);

  // Default categories can't be merged or edited (backend rejects it) — don't offer them here.
  const editable = useMemo(
    () => categories.filter((c) => !c.isReadOnly && c.isActive !== false),
    [categories],
  );

  const grouped = useMemo(() => {
    const byType: Record<string, any[]> = { expense: [], income: [], both: [] };
    editable.forEach((c) => {
      (byType[c.type] ||= []).push(c);
    });
    return byType;
  }, [editable]);

  const selectedCategories = editable.filter((c) => selectedIds.has(c.id));
  const primary = selectedCategories.find((c) => c.id === primaryId) || null;
  const secondaries = selectedCategories.filter((c) => c.id !== primaryId);
  const canMerge = !!primary && secondaries.length > 0;

  const toggle = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        if (primaryId === id) setPrimaryId(null);
      } else {
        next.add(id);
        // First category picked becomes the default primary suggestion.
        if (!primaryId) setPrimaryId(id);
      }
      return next;
    });
  };

  const handleIconChange = (categoryId: string, icon: string) => {
    updateCategory.mutate({ id: categoryId, data: { icon } });
  };

  const handleMerge = () => {
    if (!canMerge || !primary) return;
    mergeMutation.mutate(
      { primaryId: primary.id, secondaryIds: secondaries.map((c) => c.id) },
      {
        onSuccess: () => {
          setSelectedIds(new Set());
          setPrimaryId(null);
        },
      },
    );
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Click a category's icon to change it instantly. Check two or more to merge them — pick which
        one to keep and everything else (transactions, budgets, patterns) moves over. Default
        categories can't be edited or merged here.
      </p>

      <div className="space-y-4">
        {(['expense', 'income', 'both'] as const).map((type) =>
          grouped[type].length > 0 ? (
            <section key={type}>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {type === 'both' ? 'Income & Expense' : type}
              </h3>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {grouped[type].map((category) => {
                  const checked = selectedIds.has(category.id);
                  return (
                    <div
                      key={category.id}
                      className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggle(category.id)}
                        aria-label={`Select ${category.name} for merge`}
                      />
                      <span className="flex-1 truncate text-foreground">{category.name}</span>
                      <IconPickerPopover
                        value={category.icon}
                        color={category.color}
                        onChange={(icon) => handleIconChange(category.id, icon)}
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null,
        )}
        {editable.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">
            You don't have any custom categories yet.
          </p>
        )}
      </div>

      {selectedCategories.length > 0 && (
        <div className="rounded-lg border border-border bg-muted/30 p-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Keep which one?
          </p>
          <div className="flex flex-wrap gap-2">
            {selectedCategories.map((category) => (
              <label
                key={category.id}
                className="flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-sm cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-primary/10"
              >
                <input
                  type="radio"
                  name="primary-category"
                  checked={primaryId === category.id}
                  onChange={() => setPrimaryId(category.id)}
                />
                {category.name}
              </label>
            ))}
          </div>

          {canMerge && primary && (
            <p className="mt-3 flex flex-wrap items-center gap-1.5 text-sm text-foreground">
              {secondaries.map((c) => `"${c.name}"`).join(', ')}
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="font-medium">"{primary.name}"</span>
            </p>
          )}

          <div className="mt-3 flex justify-end">
            <Button size="sm" onClick={handleMerge} disabled={!canMerge || mergeMutation.isPending}>
              <GitMerge className="h-3.5 w-3.5" />
              {mergeMutation.isPending ? 'Merging...' : 'Merge selected'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
