import { parseYearlessDate } from './statement-date-utils';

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
 * Some issuers (e.g. BOBCARD/OneCard) print a forex-transaction's fee/GST breakdown as extra
 * indented sub-lines under the transaction row. They carry no column data of their own and, at
 * this stage, would otherwise land in whatever column x-bucket they happen to be closest to —
 * corrupting a real cell. Drop them before clustering starts.
 *
 * BOBCARD/OneCard statements also occasionally render a literal `null 2,399.00`-shaped string
 * next to a foreign transaction - a template bug on the issuer's side (the value doesn't match
 * that transaction's amount, its reward points, or anything else on the statement). Drop it the
 * same way rather than let it get mistaken for a real column value.
 */
const ANNOTATION_LINE_PATTERN =
  /^(?:forex\s*fee|(?:dcc|foreign\s*currency)\s*markup|markup\s*fee|(?:i|c|s)?gst\s*@)/i;
const NULL_ARTIFACT_PATTERN = /^null\s+[\d,]+(?:\.\d+)?$/i;

/**
 * How far (in the same 10-unit grid used below) a wrapped fragment may drift from the dated row
 * it belongs to. The largest observed raw drift is ~14pt, but rounding both the fragment's and
 * the anchor's Y to the nearest 10 can widen that gap by up to another 10pt, so this stays well
 * clear of that (and still far short of the ~35-45pt gap between two distinct real rows).
 */
const ROW_MERGE_TOLERANCE = 25;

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
    if (!text || ANNOTATION_LINE_PATTERN.test(text) || NULL_ARTIFACT_PATTERN.test(text)) continue;

    const x = Math.round(item.transform[4] / 10) * 10;
    const y = Math.round(item.transform[5] / 10) * 10;

    if (!rows.has(y)) {
      rows.set(y, new Map());
    }
    const row = rows.get(y)!;
    row.set(x, row.has(x) ? `${row.get(x)} ${text}` : text);
  }

  mergeWrappedRowsIntoAnchors(rows);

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
 * A transaction's merchant name or amount can render a few points above/below its date (e.g. a
 * two-line cell where the renderer vertically centers content differently per column), landing
 * in its own y-bucket instead of the row it belongs to. Reattach every such fragment to the
 * nearest row that has a real date in it, closest fragments first, so two fragments competing
 * for the same cell can't let a farther one win just because it was scanned first.
 */
function mergeWrappedRowsIntoAnchors(rows: Map<number, Map<number, string>>): void {
  const anchorYs = Array.from(rows.entries())
    .filter(([, cells]) =>
      Array.from(cells.values()).some((value) => parseYearlessDate(value) !== null),
    )
    .map(([y]) => y);
  if (anchorYs.length === 0) return;

  const anchorSet = new Set(anchorYs);
  const candidates: Array<{ orphanY: number; anchorY: number; distance: number }> = [];

  for (const orphanY of rows.keys()) {
    if (anchorSet.has(orphanY)) continue;

    let nearestAnchorY = anchorYs[0];
    let nearestDistance = Math.abs(orphanY - nearestAnchorY);
    for (const anchorY of anchorYs) {
      const distance = Math.abs(orphanY - anchorY);
      if (distance < nearestDistance) {
        nearestAnchorY = anchorY;
        nearestDistance = distance;
      }
    }
    if (nearestDistance <= ROW_MERGE_TOLERANCE) {
      candidates.push({ orphanY, anchorY: nearestAnchorY, distance: nearestDistance });
    }
  }

  candidates.sort((a, b) => a.distance - b.distance);

  for (const { orphanY, anchorY } of candidates) {
    const orphanRow = rows.get(orphanY);
    const anchorRow = rows.get(anchorY);
    if (!orphanRow || !anchorRow) continue;

    for (const [x, text] of orphanRow) {
      if (!anchorRow.has(x)) {
        anchorRow.set(x, text);
      }
    }
    rows.delete(orphanY);
  }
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
