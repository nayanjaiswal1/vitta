import type { NotionTable } from './notion-table.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      'notion-table': React.DetailedHTMLProps<React.HTMLAttributes<NotionTable>, NotionTable> & {
        readonly?: string;
      };
    }
  }
}

/** Maps the app's theme tokens onto the table's CSS variables. */
export const NOTION_TABLE_THEME = {
  '--nt-line': 'hsl(var(--border))',
  '--nt-hover': 'hsl(var(--muted) / 0.5)',
  '--nt-focus': 'hsl(var(--primary))',
  '--nt-menu-bg': 'hsl(var(--popover))',
} as React.CSSProperties;
