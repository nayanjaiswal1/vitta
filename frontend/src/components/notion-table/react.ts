import type { CSSProperties, DetailedHTMLProps, HTMLAttributes } from 'react';
import type { NotionTable } from './notion-table.js';

declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- React 19 JSX augmentation requires a namespace
  namespace JSX {
    interface IntrinsicElements {
      'notion-table': DetailedHTMLProps<HTMLAttributes<NotionTable>, NotionTable> & {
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
} as CSSProperties;
