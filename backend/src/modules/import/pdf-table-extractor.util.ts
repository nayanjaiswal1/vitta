/**
 * Shared PDF table reconstruction. pdfjs-dist only gives us positioned text items (no real
 * table model), so every statement parser needs the same two techniques to recover rows/cells:
 * cluster by (x, y) when we still have position data, or split on wide whitespace gaps when we
 * only have plain text (e.g. after OCR). Both return the one canonical shape the rest of the
 * statement-parsing pipeline (NormalizedStatementDocument.tables) expects.
 */

export interface StatementTable {
  data: Array<{ cells: string[] }>;
}

interface PositionedTextItem {
  str: string;
  transform: number[];
}

/**
 * Groups text items into rows by Y position and columns by X position, snapping both to a
 * 10-unit grid so items that are visually aligned but off by a point or two still cluster
 * together. Rows with fewer than 2 columns are dropped — a single free-floating word isn't a
 * table row.
 */
export function extractTableFromPositionedItems(items: PositionedTextItem[]): StatementTable {
  const rows = new Map<number, Map<number, string>>();

  for (const item of items) {
    const text = item.str.trim();
    if (!text) continue;

    const x = Math.round(item.transform[4] / 10) * 10;
    const y = Math.round(item.transform[5] / 10) * 10;

    if (!rows.has(y)) {
      rows.set(y, new Map());
    }
    const row = rows.get(y)!;
    row.set(x, row.has(x) ? `${row.get(x)} ${text}` : text);
  }

  const sortedRows = Array.from(rows.entries()).sort((a, b) => b[0] - a[0]);

  const data = sortedRows
    .map(([, rowMap]) => {
      const sortedCols = Array.from(rowMap.entries()).sort((a, b) => a[0] - b[0]);
      return { cells: sortedCols.map(([, text]) => text) };
    })
    .filter((row) => row.cells.length >= 2);

  return { data };
}

/**
 * Fallback for when we only have plain extracted text (no positioned items) — splits on runs
 * of 2+ spaces, which is how most PDF text extractors render column gaps.
 */
export function extractTablesFromText(text: string): StatementTable[] {
  const tables: StatementTable[] = [];
  let current: Array<{ cells: string[] }> = [];

  const flush = () => {
    if (current.length > 0) {
      tables.push({ data: current });
      current = [];
    }
  };

  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) {
      flush();
      continue;
    }

    const cells = trimmed.split(/\s{2,}/);
    if (cells.length > 1) {
      current.push({ cells });
    } else {
      flush();
    }
  }
  flush();

  return tables;
}
