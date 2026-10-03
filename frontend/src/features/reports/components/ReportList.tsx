import { Copy, Eye, History, Pencil, Trash2 } from 'lucide-react';
import { ConfigDrivenMenu, type MenuActionItem } from '@/components/shared/ConfigDrivenMenu';
import { KIND_META, periodLabel } from '../config/reportMeta';
import type { Report } from '../types';
import { DownloadMenu } from './ReportPreview';

export interface ReportActions {
  onOpen: (report: Report) => void;
  onEdit: (report: Report) => void;
  onDuplicate: (report: Report) => void;
  onHistory: (report: Report) => void;
  onDelete: (report: Report) => void;
}

export default function ReportList({ reports, ...actions }: { reports: Report[] } & ReportActions) {
  return (
    <ul className="divide-y overflow-hidden rounded-lg border bg-card">
      {reports.map((report) => {
        const meta = KIND_META[report.kind] ?? KIND_META.custom;
        const Icon = meta.icon;
        const menu: MenuActionItem[] = [
          { id: 'open', icon: Eye, label: 'Open', onClick: () => actions.onOpen(report) },
          { id: 'edit', icon: Pencil, label: 'Edit', onClick: () => actions.onEdit(report) },
          {
            id: 'duplicate',
            icon: Copy,
            label: 'Duplicate',
            onClick: () => actions.onDuplicate(report),
          },
          {
            id: 'history',
            icon: History,
            label: 'Download history',
            onClick: () => actions.onHistory(report),
            separator: 'after',
          },
          {
            id: 'delete',
            icon: Trash2,
            label: 'Delete',
            onClick: () => actions.onDelete(report),
            className: 'text-destructive focus:text-destructive focus:bg-destructive/10',
          },
        ];

        return (
          <li key={report.id} className="flex items-center gap-3 px-3 py-2.5 hover:bg-muted/40">
            <button
              type="button"
              onClick={() => actions.onOpen(report)}
              className="flex min-w-0 flex-1 items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 rounded-md"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-medium">{report.name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {meta.label} · {periodLabel(report)}
                </span>
              </span>
            </button>
            <div className="hidden sm:block">
              <DownloadMenu report={report} />
            </div>
            <ConfigDrivenMenu
              label="Report"
              actions={menu}
              triggerAriaLabel={`Actions for ${report.name}`}
            />
          </li>
        );
      })}
    </ul>
  );
}
