import PDFDocument from 'pdfkit';
import {
  formatReportValue,
  humanizeKey,
  pickReportChart,
  reportValueKind,
} from '@shared/reports/format';
import type { ReportData } from './report-generator.service';

/**
 * One designed layout for every report kind: header band, figure tiles, the monthly
 * health review, a chart, then the rows as tables (one per section) and page numbers.
 * Everything is driven by the report's data, so a new report kind needs no PDF code.
 */

const COLOR = {
  ink: '#0f172a',
  muted: '#64748b',
  line: '#e2e8f0',
  soft: '#f1f5f9',
  accent: '#0d9488',
  accentSoft: '#ccfbf1',
  second: '#94a3b8',
  negative: '#dc2626',
  white: '#ffffff',
};

const PAGE_MARGIN = 40;
const FONT = 'Helvetica';
const BOLD = 'Helvetica-Bold';
const TILE_COLUMNS = 3;
const ROW_HEIGHT = 20;
const MAX_TABLE_COLUMNS = 7;
/** Clips a cell to one line (pdfkit still wraps text given a width unless a height is set). */
const ONE_LINE = 11;

export interface PdfReportInput {
  title: string;
  subtitle: string;
  data: ReportData;
  formatMoney: (n: number) => string;
  locale: string;
}

type Doc = InstanceType<typeof PDFDocument>;

export function renderReportPdf(doc: Doc, input: PdfReportInput): void {
  const { data } = input;
  const fmt = (key: string, value: unknown) =>
    formatReportValue(key, value, input.formatMoney, input.locale);

  header(doc, input);
  tiles(doc, data.summary, fmt);
  if (data.review) review(doc, data.review);
  chart(doc, data.details, fmt);

  const sections = groupBySection(data.details);
  if (sections.length === 0) {
    sectionTitle(doc, 'Details');
    doc.font(FONT).fontSize(10).fillColor(COLOR.muted).text('Nothing to show for this period.');
  }
  for (const [name, rows] of sections) {
    sectionTitle(doc, name || 'Details');
    table(doc, rows, fmt);
  }
  if (data.expenses?.length) {
    sectionTitle(doc, `Every expense (${data.expenses.length})`);
    table(doc, data.expenses, fmt);
  }

  footer(doc, input.title);
}

const contentWidth = (doc: Doc) => doc.page.width - PAGE_MARGIN * 2;

function ensureSpace(doc: Doc, height: number) {
  if (doc.y + height > doc.page.height - PAGE_MARGIN - 20) {
    doc.addPage();
    doc.y = PAGE_MARGIN;
  }
}

function header(doc: Doc, input: PdfReportInput) {
  const height = 86;
  doc.rect(0, 0, doc.page.width, height).fill(COLOR.accent);
  doc
    .fillColor(COLOR.white)
    .font(BOLD)
    .fontSize(22)
    .text(input.title, PAGE_MARGIN, 24, { width: contentWidth(doc) * 0.7 });
  doc.font(FONT).fontSize(10).fillColor(COLOR.accentSoft).text(input.subtitle, PAGE_MARGIN, 54);
  doc.text(
    `Generated ${new Date(input.data.metadata.generatedAt).toLocaleDateString(input.locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })}`,
    PAGE_MARGIN,
    54,
    { width: contentWidth(doc), align: 'right' },
  );
  doc.y = height + 24;
}

function sectionTitle(doc: Doc, title: string) {
  ensureSpace(doc, 60);
  doc.moveDown(0.6);
  doc.font(BOLD).fontSize(12).fillColor(COLOR.ink).text(title, PAGE_MARGIN, doc.y);
  doc.moveDown(0.4);
}

function tiles(
  doc: Doc,
  summary: Record<string, unknown>,
  fmt: (key: string, value: unknown) => string,
) {
  const entries = Object.entries(summary).filter(([, v]) => v !== null && v !== '');
  if (!entries.length) return;
  const gap = 10;
  const width = (contentWidth(doc) - gap * (TILE_COLUMNS - 1)) / TILE_COLUMNS;
  const height = 52;

  entries.forEach(([key, value], i) => {
    const col = i % TILE_COLUMNS;
    if (col === 0 && i > 0) doc.y += height + gap;
    if (col === 0) ensureSpace(doc, height);
    const x = PAGE_MARGIN + col * (width + gap);
    const y = doc.y;
    doc.roundedRect(x, y, width, height, 6).fill(COLOR.soft);
    doc
      .font(FONT)
      .fontSize(8)
      .fillColor(COLOR.muted)
      .text(humanizeKey(key).toUpperCase(), x + 10, y + 10, {
        width: width - 20,
        lineBreak: false,
      });
    const negative = reportValueKind(key, value) === 'money' && (value as number) < 0;
    doc
      .font(BOLD)
      .fontSize(15)
      .fillColor(negative ? COLOR.negative : COLOR.ink)
      .text(fmt(key, value), x + 10, y + 24, { width: width - 20, lineBreak: false });
    doc.y = y;
  });
  doc.y += height + 8;
}

function review(doc: Doc, data: NonNullable<ReportData['review']>) {
  sectionTitle(doc, 'Financial health');
  const x = PAGE_MARGIN;
  const width = contentWidth(doc);
  const top = doc.y;

  doc.font(BOLD).fontSize(26).fillColor(COLOR.accent).text(`${data.score}`, x, top, {
    continued: true,
  });
  doc.font(FONT).fontSize(12).fillColor(COLOR.muted).text(` / 100  ·  ${data.rating}`);
  // Score bar
  const barY = doc.y + 12;
  doc.roundedRect(x, barY, width, 6, 3).fill(COLOR.line);
  doc
    .roundedRect(x, barY, (width * Math.max(0, Math.min(100, data.score))) / 100, 6, 3)
    .fill(COLOR.accent);
  doc.y = barY + 16;

  const columnWidth = (width - 20) / 2;
  const listTop = doc.y;
  bullets(doc, 'How it went', data.highlights, x, listTop, columnWidth);
  const leftBottom = doc.y;
  bullets(doc, 'What to do next', data.suggestions, x + columnWidth + 20, listTop, columnWidth);
  doc.y = Math.max(leftBottom, doc.y) + 6;
  doc.x = PAGE_MARGIN;
}

function bullets(doc: Doc, title: string, lines: string[], x: number, y: number, width: number) {
  doc.font(BOLD).fontSize(10).fillColor(COLOR.ink).text(title, x, y, { width });
  doc.font(FONT).fontSize(9.5).fillColor(COLOR.ink);
  for (const line of lines) {
    doc.moveDown(0.25);
    const lineY = doc.y;
    doc.circle(x + 3, lineY + 4.5, 1.6).fill(COLOR.accent);
    doc.fillColor(COLOR.ink).text(line, x + 12, lineY, { width: width - 12 });
  }
}

function chart(
  doc: Doc,
  rows: Record<string, unknown>[],
  fmt: (key: string, value: unknown) => string,
) {
  const picked = pickReportChart(rows);
  if (!picked) return;
  const width = contentWidth(doc);
  const values = picked.rows.flatMap((r) => picked.series.map((s) => Number(r[s]) || 0));
  const max = Math.max(...values.map(Math.abs), 1);
  const colors = [COLOR.accent, COLOR.second];

  if (picked.ranked) {
    const height = picked.rows.length * 22 + 10;
    sectionTitle(doc, 'At a glance');
    ensureSpace(doc, height);
    const labelWidth = 130;
    const valueWidth = 90;
    const barMax = width - labelWidth - valueWidth - 10;
    let y = doc.y;
    for (const row of picked.rows) {
      const value = Number(row[picked.series[0]]) || 0;
      doc
        .font(FONT)
        .fontSize(9)
        .fillColor(COLOR.ink)
        .text(fmt(picked.label, row[picked.label]), PAGE_MARGIN, y + 3, {
          width: labelWidth - 8,
          lineBreak: false,
          height: ONE_LINE,
          ellipsis: true,
        });
      doc
        .roundedRect(
          PAGE_MARGIN + labelWidth,
          y,
          Math.max(2, (barMax * Math.abs(value)) / max),
          14,
          3,
        )
        .fill(value < 0 ? COLOR.negative : COLOR.accent);
      doc
        .fillColor(COLOR.muted)
        .text(fmt(picked.series[0], value), PAGE_MARGIN + width - valueWidth, y + 3, {
          width: valueWidth,
          align: 'right',
        });
      y += 22;
    }
    doc.y = y + 4;
    return;
  }

  // Paired series: grouped columns per period, with a legend.
  const height = 150;
  sectionTitle(doc, 'At a glance');
  ensureSpace(doc, height + 40);
  let legendX = PAGE_MARGIN;
  picked.series.forEach((s, i) => {
    doc.circle(legendX + 4, doc.y + 4, 4).fill(colors[i]);
    doc
      .font(FONT)
      .fontSize(9)
      .fillColor(COLOR.muted)
      .text(humanizeKey(s), legendX + 12, doc.y, {
        lineBreak: false,
      });
    legendX += 12 + doc.widthOfString(humanizeKey(s)) + 18;
  });
  const top = doc.y + 18;
  const baseline = top + height;
  doc
    .moveTo(PAGE_MARGIN, baseline)
    .lineTo(PAGE_MARGIN + width, baseline)
    .lineWidth(0.5)
    .stroke(COLOR.line);

  const slot = width / picked.rows.length;
  const barWidth = Math.min(22, (slot - 12) / picked.series.length);
  picked.rows.forEach((row, i) => {
    const groupWidth = barWidth * picked.series.length + 2 * (picked.series.length - 1);
    const startX = PAGE_MARGIN + i * slot + (slot - groupWidth) / 2;
    picked.series.forEach((s, j) => {
      const value = Math.max(0, Number(row[s]) || 0);
      const h = (height * value) / max;
      doc.rect(startX + j * (barWidth + 2), baseline - h, barWidth, h).fill(colors[j]);
    });
    doc
      .font(FONT)
      .fontSize(8)
      .fillColor(COLOR.muted)
      .text(fmt(picked.label, row[picked.label]), PAGE_MARGIN + i * slot, baseline + 5, {
        width: slot,
        align: 'center',
        lineBreak: false,
      });
  });
  doc.y = baseline + 22;
  doc.x = PAGE_MARGIN;
}

function groupBySection(rows: Record<string, unknown>[]): [string, Record<string, unknown>[]][] {
  const groups = new Map<string, Record<string, unknown>[]>();
  for (const { section, ...row } of rows) {
    const name = typeof section === 'string' ? section : '';
    groups.set(name, [...(groups.get(name) ?? []), row]);
  }
  return [...groups.entries()].filter(([, list]) => list.length > 0);
}

function table(
  doc: Doc,
  rows: Record<string, unknown>[],
  fmt: (key: string, value: unknown) => string,
) {
  const columns = Object.keys(rows[0])
    .filter((k) => k !== 'id')
    .slice(0, MAX_TABLE_COLUMNS);
  // A column's kind comes from its first non-empty value (the first row may be blank).
  const sample = (k: string) => rows.find((r) => r[k] !== null && r[k] !== undefined)?.[k];
  const kinds = columns.map((k) => reportValueKind(k, sample(k)));
  const numeric = kinds.map((kind) => ['money', 'count', 'percent'].includes(kind));
  // Number/date columns fit their header (bold 8pt) or 84pt; text columns share the rest.
  const isFixed = kinds.map((kind, i) => numeric[i] || kind === 'date');
  doc.font(BOLD).fontSize(8);
  const fixedWidths = columns.map((k) =>
    Math.max(84, doc.widthOfString(humanizeKey(k).toUpperCase()) + 14),
  );
  const fixedTotal = fixedWidths.reduce((sum, w, i) => sum + (isFixed[i] ? w : 0), 0);
  const flexCount = isFixed.filter((f) => !f).length;
  const flexWidth = (contentWidth(doc) - fixedTotal) / Math.max(1, flexCount);
  const widths = columns.map((_, i) => (isFixed[i] ? fixedWidths[i] : flexWidth));

  const drawHeader = () => {
    ensureSpace(doc, ROW_HEIGHT * 2);
    const y = doc.y;
    doc.rect(PAGE_MARGIN, y, contentWidth(doc), ROW_HEIGHT).fill(COLOR.soft);
    let x = PAGE_MARGIN;
    columns.forEach((key, i) => {
      doc
        .font(BOLD)
        .fontSize(8)
        .fillColor(COLOR.muted)
        .text(humanizeKey(key).toUpperCase(), x + 6, y + 6, {
          width: widths[i] - 12,
          align: numeric[i] ? 'right' : 'left',
          lineBreak: false,
        });
      x += widths[i];
    });
    doc.y = y + ROW_HEIGHT;
  };

  drawHeader();
  rows.forEach((row, r) => {
    if (doc.y + ROW_HEIGHT > doc.page.height - PAGE_MARGIN - 20) {
      doc.addPage();
      doc.y = PAGE_MARGIN;
      drawHeader();
    }
    const y = doc.y;
    if (r % 2 === 1) doc.rect(PAGE_MARGIN, y, contentWidth(doc), ROW_HEIGHT).fill('#f8fafc');
    let x = PAGE_MARGIN;
    columns.forEach((key, i) => {
      const value = row[key];
      const negative = reportValueKind(key, value) === 'money' && (value as number) < 0;
      doc
        .font(FONT)
        .fontSize(9)
        .fillColor(negative ? COLOR.negative : COLOR.ink)
        .text(fmt(key, value), x + 6, y + 6, {
          width: widths[i] - 12,
          align: numeric[i] ? 'right' : 'left',
          lineBreak: false,
          height: ONE_LINE,
          ellipsis: true,
        });
      x += widths[i];
    });
    doc
      .moveTo(PAGE_MARGIN, y + ROW_HEIGHT)
      .lineTo(PAGE_MARGIN + contentWidth(doc), y + ROW_HEIGHT)
      .lineWidth(0.5)
      .stroke(COLOR.line);
    doc.y = y + ROW_HEIGHT;
  });
  doc.x = PAGE_MARGIN;
  doc.moveDown(0.5);
}

function footer(doc: Doc, title: string) {
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    const y = doc.page.height - PAGE_MARGIN + 10;
    // Writing below the bottom margin would add a page; lift it while drawing the footer.
    const bottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    doc.font(FONT).fontSize(8).fillColor(COLOR.muted);
    doc.text(title, PAGE_MARGIN, y, { lineBreak: false });
    doc.text(`Page ${i - range.start + 1} of ${range.count}`, PAGE_MARGIN, y, {
      width: contentWidth(doc),
      align: 'right',
      lineBreak: false,
    });
    doc.page.margins.bottom = bottom;
  }
}
