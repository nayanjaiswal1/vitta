import { Lock } from 'lucide-react';

/** Shown in place of a feature the backend has not enabled for this account. */
export function UpgradePrompt() {
  return (
    <div className="flex items-start gap-4 rounded-lg border border-border bg-card p-6">
      <Lock className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <div>
        <h2 className="font-semibold text-foreground">Not available on your account</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          This feature is switched off for your account. Paid plans are not on sale yet.
        </p>
      </div>
    </div>
  );
}
