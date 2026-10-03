import { useEffect, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ChangeHistoryList } from '@/features/change-history/ChangeHistoryList';
import { AiSyncMode, AiSyncWorkspace } from './AiSyncWorkspace';

/**
 * Floating AI sync & edit: a chat-style feed. Scroll up for every past change (each revertible);
 * the workspace for a new upload or AI edit sits at the end.
 */
export default function AiSyncChat() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AiSyncMode>('files');
  const workspaceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) workspaceRef.current?.scrollIntoView({ block: 'start' });
  }, [open]);

  if (!open) {
    return (
      <Button
        onClick={() => setOpen(true)}
        size="icon"
        className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full shadow-lg transition-transform hover:scale-110"
        aria-label="Open AI sync & edit"
      >
        <Sparkles className="h-6 w-6" />
      </Button>
    );
  }

  return (
    <section
      role="dialog"
      aria-label="AI sync & edit"
      className="fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-border bg-background shadow-2xl sm:w-[min(960px,92vw)]"
    >
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
          <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
          AI sync &amp; edit
        </h2>
        <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Close">
          <X className="h-4 w-4" />
        </Button>
      </header>
      <div className="flex-1 space-y-6 overflow-y-auto p-4">
        <ChangeHistoryList chat />
        <div ref={workspaceRef}>
          <AiSyncWorkspace
            mode={mode}
            onModeChange={setMode}
            onEditApplied={() => navigate('/transactions')}
          />
        </div>
      </div>
    </section>
  );
}
