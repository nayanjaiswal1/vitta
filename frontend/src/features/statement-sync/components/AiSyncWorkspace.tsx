import { ReactNode, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Upload, PencilLine } from 'lucide-react';
import { categoriesApi, transactionsApi } from '@services/api';
import { Card } from '@/design-system';
import { cn } from '@/lib/utils';
import { Tabs } from '@components/tabs';
import { AiBulkEditPanel } from '@/features/transactions/components/AiBulkEditPanel';
import { extractArrayData } from '@/utils/response';
import { UploadFilesPanel } from './UploadFilesPanel';
import { StatementReview } from './StatementReview';
import { plural } from './UploadTasks';

export type AiSyncMode = 'files' | 'edit';

const STEPS = ['Prepare', 'Review', 'Apply'];

export function Stepper({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-2 text-sm" aria-label="Progress">
      {STEPS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className="flex flex-1 items-center gap-2 last:flex-none">
            <span
              aria-current={active ? 'step' : undefined}
              className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors',
                done && 'border-primary bg-primary text-primary-foreground',
                active && 'border-primary text-primary',
                !done && !active && 'border-border text-muted-foreground',
              )}
            >
              {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
            </span>
            <span
              className={cn(
                'font-medium',
                active || done ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              {label}
            </span>
            {i < STEPS.length - 1 && (
              <span
                className={cn('h-px flex-1', done ? 'bg-primary' : 'bg-border')}
                aria-hidden="true"
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

interface AiSyncWorkspaceProps {
  mode: AiSyncMode;
  onModeChange: (mode: AiSyncMode) => void;
  /** Rows to edit (a selection or the filtered list); omitted → the AI finds the rows. */
  transactions?: any[];
  onEditApplied: () => void;
  /** Extra column beside the workspace (the full page's info + history). */
  aside?: ReactNode;
  /** Where the flow is (0 prepare, 1 review, 2 apply); null in the edit tab. The page draws the stepper. */
  onStepChange?: (step: number | null) => void;
}

/**
 * Both AI round trips: "From files" (upload/paste statements, invoices, receipts → match against
 * the app → add/fix/delete) and "Edit transactions" (AI bulk edit of existing rows). Both land in
 * the same revertible change history.
 */
export function AiSyncWorkspace({
  mode,
  onModeChange,
  transactions: passed,
  onEditApplied,
  aside,
  onStepChange,
}: AiSyncWorkspaceProps) {
  // Opened directly (no list passed from the Transactions page): edit the default list.
  const { data: fetched } = useQuery({
    queryKey: ['transactions', 'ai-sync'],
    queryFn: () => transactionsApi.getAll({}),
    enabled: !passed,
  });
  const transactions = passed ?? extractArrayData(fetched);
  const { data: categoryData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.getAll(),
  });
  const categories = extractArrayData(categoryData as any) as {
    id: string;
    name: string;
    type?: string;
  }[];
  const [reviewFile, setReviewFile] = useState<File | null>(null);
  // Review is a real history entry (?step=review), so Back/Forward move between the steps.
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const reviewing = !!reviewFile && params.get('step') === 'review';
  useEffect(() => {
    // A reload or shared link has no file to review: fall back to the first step.
    if (!reviewFile && params.get('step') === 'review') {
      setParams(
        (p) => {
          p.delete('step');
          return p;
        },
        { replace: true },
      );
    }
  }, [reviewFile, params, setParams]);
  const [applying, setApplying] = useState(false);
  // The combined grid of "From files" takes the full width; the side panel moves below it.
  const [wide, setWide] = useState(false);

  const step = mode === 'edit' ? null : applying ? 2 : reviewing ? 1 : 0;
  useEffect(() => onStepChange?.(step), [step, onStepChange]);

  return (
    <div className="w-full space-y-5">
      {!reviewing && (
        <Tabs
          tabs={[
            { id: 'files', label: 'From files', icon: <Upload className="h-4 w-4" /> },
            { id: 'edit', label: 'Edit transactions', icon: <PencilLine className="h-4 w-4" /> },
          ]}
          activeTab={mode}
          onTabChange={(id) => onModeChange(id as AiSyncMode)}
          variant="pills"
        />
      )}

      {/* Kept mounted (just hidden) during review, so "Back" returns to the combined data. */}
      <div
        className={cn(
          'grid grid-cols-1 gap-5',
          aside && !(wide && mode === 'files') && 'lg:grid-cols-[minmax(0,1fr)_340px]',
          reviewing && 'hidden',
        )}
      >
        <div className="min-w-0">
          {mode === 'files' ? (
            <UploadFilesPanel
              isComparing={reviewing}
              onWideChange={setWide}
              onReview={(file) => {
                setReviewFile(file);
                setParams((p) => {
                  p.set('step', 'review');
                  return p;
                });
              }}
            />
          ) : (
            <Card className="p-4 sm:p-6">
              <p className="mb-4 text-sm text-muted-foreground">
                {passed
                  ? `Working on ${plural(transactions.length, 'transaction')} from your list.`
                  : 'Select rows on the Transactions page to edit just those, or describe the change and the AI finds the rows.'}
              </p>
              <AiBulkEditPanel
                searchFirst={!passed}
                transactions={transactions}
                categories={categories}
                onApplied={onEditApplied}
              />
            </Card>
          )}
        </div>
        {aside}
      </div>

      {reviewing && reviewFile && (
        <StatementReview
          key={reviewFile.name + reviewFile.lastModified}
          file={reviewFile}
          onBack={() => navigate(-1)}
          onApplyingChange={setApplying}
        />
      )}
    </div>
  );
}
