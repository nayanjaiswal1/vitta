import { useState } from 'react';
import * as LucideIcons from 'lucide-react';
import { Sparkles, GitMerge, Network, Palette, Loader2, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCategoryRecalibration } from '../hooks/useCategoryRecalibration';
import type {
  CategoryRecalibrationSuggestions,
  MergeSuggestion,
  ReparentSuggestion,
  IconFixSuggestion,
  RecalibrationAction,
} from '@services/api/categories.api';

interface AiSuggestionsPanelProps {
  categories: any[];
}

function CategoryIcon({ name, className }: { name?: string | null; className?: string }) {
  if (!name) return <span className={className}>—</span>;
  const Icon = (LucideIcons as any)[name] as
    | React.ComponentType<{ className?: string }>
    | undefined;
  return Icon ? <Icon className={className} /> : <span className={className}>{name}</span>;
}

function suggestionKey(prefix: string, index: number) {
  return `${prefix}-${index}`;
}

export default function AiSuggestionsPanel({ categories }: AiSuggestionsPanelProps) {
  const {
    analyze,
    analysis,
    isAnalyzing,
    isAnalyzeError,
    apply,
    isQueuing,
    isApplyInFlight,
    job,
  } = useCategoryRecalibration();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [hasStarted, setHasStarted] = useState(false);

  const byId = new Map(categories.map((c) => [c.id, c]));
  const nameOf = (id: string | null) =>
    id ? byId.get(id)?.name || 'Unknown category' : 'No parent';

  const handleOpenAnalyze = () => {
    setHasStarted(true);
    setSelected(new Set());
    analyze();
  };

  const toggle = (key: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const suggestions: CategoryRecalibrationSuggestions = analysis || {
    merges: [],
    reparents: [],
    iconFixes: [],
  };
  const totalSuggestions =
    suggestions.merges.length + suggestions.reparents.length + suggestions.iconFixes.length;

  const handleApply = () => {
    const actions: RecalibrationAction[] = [];
    suggestions.merges.forEach((m, i) => {
      if (selected.has(suggestionKey('merge', i))) actions.push({ type: 'merge', ...m });
    });
    suggestions.reparents.forEach((r, i) => {
      if (selected.has(suggestionKey('reparent', i))) actions.push({ type: 'reparent', ...r });
    });
    suggestions.iconFixes.forEach((f, i) => {
      if (selected.has(suggestionKey('iconFix', i))) actions.push({ type: 'iconFix', ...f });
    });
    if (actions.length === 0) return;
    apply(actions);
  };

  const jobDone = job?.status === 'completed';
  const jobFailed = job?.status === 'failed';
  const selectedCount = selected.size;

  return (
    <div>
      {!hasStarted && (
        <div className="flex flex-col items-center gap-4 py-8 text-center">
          <Sparkles className="h-10 w-10 text-primary" />
          <div>
            <p className="font-medium text-foreground">Let AI review your categories</p>
            <p className="mt-1 text-sm text-muted-foreground max-w-md">
              We'll scan your own categories (default categories are never touched) for duplicates
              worth merging, parent/child placements that look off, and icons that are missing or
              don't match. Nothing changes until you pick what to apply.
            </p>
          </div>
          <Button onClick={handleOpenAnalyze}>Scan my categories</Button>
        </div>
      )}

      {hasStarted && isAnalyzing && (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Analyzing your categories...</p>
        </div>
      )}

      {hasStarted && !isAnalyzing && isAnalyzeError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          Something went wrong analyzing your categories. Try again.
        </div>
      )}

      {hasStarted && !isAnalyzing && analysis && totalSuggestions === 0 && !jobDone && (
        <div className="flex flex-col items-center gap-2 py-12 text-center">
          <CheckCircle2 className="h-8 w-8 text-success" />
          <p className="text-sm text-muted-foreground">
            Your categories look clean — nothing to suggest.
          </p>
        </div>
      )}

      {(isQueuing || isApplyInFlight) && (
        <div className="mb-4 flex items-center gap-3 rounded-lg border border-primary/30 bg-primary/10 p-4">
          <Loader2 className="h-5 w-5 animate-spin text-primary flex-shrink-0" />
          <p className="text-sm text-foreground">
            Applying your selected changes in the background...
          </p>
        </div>
      )}

      {jobDone && job?.result && (
        <div className="mb-4 rounded-lg border border-success/30 bg-success/10 p-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
            <div className="text-sm text-foreground">
              <p className="font-medium">
                Applied {job.result.applied.length} change
                {job.result.applied.length !== 1 ? 's' : ''}
                {job.result.skipped.length > 0 && `, skipped ${job.result.skipped.length}`}
              </p>
              {job.result.skipped.length > 0 && (
                <ul className="mt-2 list-disc list-inside text-muted-foreground">
                  {job.result.skipped.map((s, i) => (
                    <li key={i}>
                      {s.type}: {s.reason}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {jobFailed && (
        <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {job?.failedReason || 'Applying changes failed.'}
        </div>
      )}

      {hasStarted && !isAnalyzing && analysis && !jobDone && totalSuggestions > 0 && (
        <div className="space-y-6">
          {suggestions.merges.length > 0 && (
            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground uppercase tracking-wide">
                <GitMerge className="h-4 w-4" /> Duplicate categories
              </h3>
              <div className="space-y-2">
                {suggestions.merges.map((m: MergeSuggestion, i) => {
                  const key = suggestionKey('merge', i);
                  return (
                    <label
                      key={key}
                      className="flex items-start gap-3 rounded-lg border border-border bg-card p-3 cursor-pointer hover:bg-accent/50"
                    >
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={selected.has(key)}
                        onChange={() => toggle(key)}
                      />
                      <div className="flex-1 text-sm">
                        <p className="font-medium text-foreground">
                          Merge {m.secondaryIds.map((id) => `"${nameOf(id)}"`).join(', ')} into "
                          {nameOf(m.primaryId)}"
                        </p>
                        <p className="mt-1 text-muted-foreground">{m.reason}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Confidence: {Math.round(m.confidence * 100)}%
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </section>
          )}

          {suggestions.reparents.length > 0 && (
            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground uppercase tracking-wide">
                <Network className="h-4 w-4" /> Category tree
              </h3>
              <div className="space-y-2">
                {suggestions.reparents.map((r: ReparentSuggestion, i) => {
                  const key = suggestionKey('reparent', i);
                  const category = byId.get(r.categoryId);
                  return (
                    <label
                      key={key}
                      className="flex items-start gap-3 rounded-lg border border-border bg-card p-3 cursor-pointer hover:bg-accent/50"
                    >
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={selected.has(key)}
                        onChange={() => toggle(key)}
                      />
                      <div className="flex-1 text-sm">
                        <p className="font-medium text-foreground">
                          Move "{category?.name || 'Unknown'}": {nameOf(category?.parentId || null)}{' '}
                          → {nameOf(r.suggestedParentId)}
                        </p>
                        <p className="mt-1 text-muted-foreground">{r.reason}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Confidence: {Math.round(r.confidence * 100)}%
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </section>
          )}

          {suggestions.iconFixes.length > 0 && (
            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground uppercase tracking-wide">
                <Palette className="h-4 w-4" /> Icons
              </h3>
              <div className="space-y-2">
                {suggestions.iconFixes.map((f: IconFixSuggestion, i) => {
                  const key = suggestionKey('iconFix', i);
                  const category = byId.get(f.categoryId);
                  return (
                    <label
                      key={key}
                      className="flex items-start gap-3 rounded-lg border border-border bg-card p-3 cursor-pointer hover:bg-accent/50"
                    >
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={selected.has(key)}
                        onChange={() => toggle(key)}
                      />
                      <div className="flex-1 text-sm">
                        <p className="font-medium text-foreground flex items-center gap-2">
                          "{category?.name || 'Unknown'}":
                          <CategoryIcon name={category?.icon} className="h-4 w-4" />
                          <span className="text-muted-foreground">→</span>
                          <CategoryIcon name={f.suggestedIcon} className="h-4 w-4" />
                        </p>
                        <p className="mt-1 text-muted-foreground">{f.reason}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Confidence: {Math.round(f.confidence * 100)}%
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </section>
          )}

          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={handleApply}
              disabled={selectedCount === 0 || isQueuing || isApplyInFlight}
            >
              {isQueuing || isApplyInFlight ? 'Applying...' : `Apply selected (${selectedCount})`}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
