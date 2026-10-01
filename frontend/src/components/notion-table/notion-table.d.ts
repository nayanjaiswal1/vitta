export type ColorClass = '' | `t-${ColorName}` | `b-${ColorName}`;
export type ColorName =
  | 'gray'
  | 'brown'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'purple'
  | 'pink'
  | 'red';

export interface Column {
  key: string;
  label?: string;
  /** `image`: the value is a URL shown as a small picture, not editable. */
  type?: 'text' | 'number' | 'image';
  /** Width in px; omitted = flexible. */
  width?: number;
  /** Text alignment; number columns are right-aligned by default. */
  align?: 'left' | 'center' | 'right';
  color?: ColorClass;
}

/** A row is your own object; the table edits it in place. Its color lives under `_color`. */
export type Row = Record<string, unknown> & { _color?: ColorClass };

export interface CellChangeDetail {
  row: Row;
  index: number;
  key: string;
  value: string | number;
}
export interface RowClickDetail {
  row: Row;
  index: number;
}
export interface TableChangeDetail {
  action: 'rename' | 'color' | 'before' | 'after' | 'dup' | 'clear' | 'del' | 'move';
  target: 'row' | 'column';
  key?: string;
}

export declare class NotionTable extends HTMLElement {
  columns: Column[];
  rows: Row[];
  /** Mirrors the `readonly` attribute: no editing, handles or + New; rows emit `row-click`. */
  readOnly: boolean;
  /** Prefills rows added with + New / Enter on the last row. */
  newRow: (() => Row) | null;
  addRow(data?: Row): HTMLElement;
  addEventListener(
    type: 'cell-change',
    listener: (e: CustomEvent<CellChangeDetail>) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: 'row-click',
    listener: (e: CustomEvent<RowClickDetail>) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: 'table-change',
    listener: (e: CustomEvent<TableChangeDetail>) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
}

declare global {
  interface HTMLElementTagNameMap {
    'notion-table': NotionTable;
  }
}
