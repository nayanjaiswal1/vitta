import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { Card } from '@/design-system';
import { useBreadcrumbLabel } from '@/context/BreadcrumbContext';
import { ChangeHistoryList } from '@/features/change-history/ChangeHistoryList';
import { AiSyncMode, AiSyncWorkspace, Stepper } from '../components/AiSyncWorkspace';

/** Router state the Transactions page passes: the selection, or the filtered list. */
export interface AiSyncState {
  transactions?: any[];
}

/** Full-page home of AI sync & edit: the workspace plus an info card and the past changes. */
export default function AiSyncPage() {
  const navigate = useNavigate();
  const passed = (useLocation().state as AiSyncState | null)?.transactions;
  const [params, setParams] = useSearchParams();
  // Anything but `edit` (incl. old `?mode=statement` links) is the files mode.
  const mode: AiSyncMode = params.get('mode') === 'edit' ? 'edit' : 'files';
  const [step, setStep] = useState<number | null>(0);
  useBreadcrumbLabel('/transactions/ai-sync', 'AI sync & edit');

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-5">
      <header className="flex min-w-0 flex-wrap items-start gap-x-6 gap-y-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Sparkles className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            AI sync &amp; edit
          </h1>
          <p className="text-sm text-muted-foreground">
            Bring your accounts in line with files, or let an AI clean up your transactions.
          </p>
        </div>
        {step !== null && (
          <div className="w-full max-w-xs sm:w-72">
            <Stepper current={step} />
          </div>
        )}
      </header>
      <AiSyncWorkspace
        mode={mode}
        onModeChange={(next) => setParams({ mode: next })}
        transactions={passed}
        onStepChange={setStep}
        onEditApplied={() => navigate('/transactions')}
        aside={
          <aside className="min-w-0 space-y-4 lg:sticky lg:top-4 lg:self-start">
            <Card className="p-4">
              <h2 className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-foreground">
                <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                Nothing changes until you apply
              </h2>
              <p className="text-sm text-muted-foreground">
                You review every add, fix and delete first. Each apply is saved under past changes
                and can be reverted in one click.
              </p>
            </Card>
            <ChangeHistoryList title="Past changes" />
          </aside>
        }
      />
    </div>
  );
}
