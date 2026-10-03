import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { Input, Label, Modal, Skeleton } from '@/design-system';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useReports, useReportTemplates } from '../hooks/useReports';
import { KIND_META } from '../config/reportMeta';
import ReportList from '../components/ReportList';
import ReportPreview from '../components/ReportPreview';
import DownloadHistory from '../components/DownloadHistory';
import type { Report, ReportPeriod } from '../types';

type Dialog = { type: 'open' | 'edit' | 'history' | 'delete'; report: Report } | null;

function EditReportForm({
  report,
  saving,
  onSave,
  onCancel,
}: {
  report: Report;
  saving: boolean;
  onSave: (name: string, period: ReportPeriod) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(report.name);
  const [period, setPeriod] = useState<ReportPeriod>(report.config?.period ?? 'month');
  const fixedRange = !!report.config?.filters?.dateRange;
  const showPeriod = !KIND_META[report.kind]?.snapshot && !fixedRange;

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) onSave(name.trim(), period);
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="report-name">Name</Label>
        <Input
          id="report-name"
          value={name}
          maxLength={255}
          autoFocus
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      {showPeriod && (
        <fieldset className="space-y-1.5">
          <legend className="text-sm font-medium">Covers</legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['month', 'One month', 'Pick any month when you open it'],
                ['year', 'This year', 'January to December'],
              ] as const
            ).map(([value, label, hint]) => (
              <label
                key={value}
                className={`cursor-pointer rounded-lg border p-3 text-sm ${
                  period === value ? 'border-primary bg-primary/5' : 'hover:bg-muted/40'
                }`}
              >
                <input
                  type="radio"
                  name="period"
                  value={value}
                  checked={period === value}
                  onChange={() => setPeriod(value)}
                  className="sr-only"
                />
                <span className="block font-medium">{label}</span>
                <span className="block text-xs text-muted-foreground">{hint}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving || !name.trim()}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </div>
    </form>
  );
}

export default function ReportsPage() {
  const { reports, isLoading, addFromTemplate, update, remove, duplicate } = useReports();
  const templates = useReportTemplates();
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = () => setDialog(null);

  const owned = new Set(reports.map((r) => r.kind));
  const open = (type: NonNullable<Dialog>['type']) => (report: Report) =>
    setDialog({ type, report });

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h2 className="text-sm font-medium text-muted-foreground">Your reports</h2>
        {isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : reports.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            No reports yet. Add one below.
          </p>
        ) : (
          <ReportList
            reports={reports}
            onOpen={open('open')}
            onEdit={open('edit')}
            onHistory={open('history')}
            onDelete={open('delete')}
            onDuplicate={(r) => duplicate.mutate(r.id)}
          />
        )}
      </section>

      {templates.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground">Add a report</h2>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {templates.map((t) => {
              const Icon = (KIND_META[t.kind] ?? KIND_META.custom).icon;
              const adding =
                addFromTemplate.isPending && addFromTemplate.variables?.kind === t.kind;
              return (
                <button
                  key={t.kind}
                  type="button"
                  disabled={addFromTemplate.isPending}
                  onClick={() => addFromTemplate.mutate({ kind: t.kind })}
                  className="group flex items-start gap-3 rounded-lg border bg-card p-3 text-left transition-colors hover:border-primary/50 hover:bg-primary/5 disabled:opacity-60"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-sm font-medium">
                      {t.name}
                      {owned.has(t.kind) && (
                        <Check className="h-3.5 w-3.5 text-success" aria-label="Already added" />
                      )}
                    </span>
                    <span className="block text-xs text-muted-foreground">{t.description}</span>
                  </span>
                  <Plus
                    className={`mt-1 h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary ${
                      adding ? 'animate-spin' : ''
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </section>
      )}

      <Modal
        isOpen={dialog?.type === 'open'}
        onClose={close}
        title={dialog?.report.name ?? ''}
        size="5xl"
      >
        {dialog?.type === 'open' && <ReportPreview report={dialog.report} />}
      </Modal>

      <Modal isOpen={dialog?.type === 'edit'} onClose={close} title="Edit report" size="md">
        {dialog?.type === 'edit' && (
          <EditReportForm
            report={dialog.report}
            saving={update.isPending}
            onCancel={close}
            onSave={(name, period) =>
              update.mutate(
                {
                  id: dialog.report.id,
                  data: { name, config: { ...dialog.report.config, period } },
                },
                { onSuccess: close },
              )
            }
          />
        )}
      </Modal>

      <Modal
        isOpen={dialog?.type === 'history'}
        onClose={close}
        title="Download history"
        description={dialog?.report.name}
        size="lg"
      >
        {dialog?.type === 'history' && <DownloadHistory report={dialog.report} />}
      </Modal>

      <ConfirmDialog
        isOpen={dialog?.type === 'delete'}
        onClose={close}
        onConfirm={() => {
          if (dialog) remove.mutate(dialog.report.id, { onSuccess: close });
        }}
        title="Delete report"
        message={`Delete “${dialog?.report.name}” and its downloaded files? This can't be undone.`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={remove.isPending}
      />
    </div>
  );
}
