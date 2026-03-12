import { ReactNode } from 'react';

interface Breadcrumb {
  label: string;
  href?: string;
}

interface PageTitleProps {
  title: string;
  breadcrumbs?: Breadcrumb[];
  actions?: ReactNode;
  description?: string;
}

export function PageTitle({
  title: _title,
  breadcrumbs: _breadcrumbs,
  actions,
  description,
}: PageTitleProps) {
  return (
    <div className="mb-6">
      {/* Description and Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pr-0 md:pr-40">
        <div>{description && <p className="text-muted-foreground">{description}</p>}</div>
        {actions && <div className="flex items-center gap-3 self-end sm:self-auto">{actions}</div>}
      </div>
    </div>
  );
}
