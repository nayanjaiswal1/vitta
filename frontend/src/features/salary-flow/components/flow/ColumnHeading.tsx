import type { ReactNode } from 'react';

export function ColumnHeading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <p className="mb-2 text-center text-[12px] font-medium text-muted-foreground">
      <span className="font-semibold text-foreground">{title}</span>
      <br />
      {children}
    </p>
  );
}
