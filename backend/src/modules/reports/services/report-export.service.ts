import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import * as fs from 'fs';
import * as path from 'path';
import { Report, ReportFormat, UserSetting } from '@database/entities';
import { humanizeKey, reportValueKind } from '@shared/reports/format';
import type { ReportData } from './report-generator.service';
import { renderReportPdf } from './report-pdf';
import { getTemplateByType } from '../templates/report-templates';

const DEFAULT_CURRENCY = 'INR';
const HEADER_FILL = 'FF0D9488';
const SOFT_FILL = 'FFF1F5F9';

const EXTENSION: Record<ReportFormat, string> = {
  [ReportFormat.PDF]: 'pdf',
  [ReportFormat.EXCEL]: 'xlsx',
  [ReportFormat.CSV]: 'csv',
  [ReportFormat.JSON]: 'json',
};

/** How a report's money reads: the owner's currency, Indian grouping for INR. */
function moneyFormat(currency: string) {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  const intl = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    maximumFractionDigits: 2,
  });
  // PDF's built-in fonts only cover Latin-1 (+ €), so ₹ and friends become the code.
  const pdfSafe = (n: number) =>
    intl
      .formatToParts(n)
      .map((p) =>
        p.type === 'currency' && /[^\u0000-ÿ€]/.test(p.value) ? `${currency} ` : p.value,
      )
      .join('')
      .trim();
  const symbol = intl.formatToParts(0).find((p) => p.type === 'currency')?.value ?? currency;
  return { locale, pdfSafe, excelNumFmt: `"${symbol}"#,##0.00;[Red]-"${symbol}"#,##0.00` };
}

@Injectable()
export class ReportExportService {
  private readonly logger = new Logger(ReportExportService.name);
  private readonly uploadDir = path.join(process.cwd(), 'uploads', 'reports');

  constructor(
    @InjectRepository(UserSetting)
    private readonly userSettingRepository: Repository<UserSetting>,
  ) {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  /** Money is shown in the owner's chosen currency (Settings), INR until they pick one. */
  async exportReport(
    report: Report,
    reportData: ReportData,
    format: ReportFormat,
  ): Promise<{ filePath: string; fileName: string; fileSize: number }> {
    this.logger.log(`Exporting report ${report.id} in format: ${format}`);

    const fileName = `${report.name.replace(/[^\w-]+/g, '_')}_${Date.now()}.${EXTENSION[format]}`;
    const filePath = path.join(this.uploadDir, fileName);
    const settings = await this.userSettingRepository.findOne({ where: { userId: report.userId } });
    const money = moneyFormat(settings?.currency || DEFAULT_CURRENCY);

    switch (format) {
      case ReportFormat.PDF:
        await this.exportToPDF(report, reportData, filePath, money);
        break;
      case ReportFormat.EXCEL:
        await this.exportToExcel(report, reportData, filePath, money);
        break;
      case ReportFormat.CSV:
        fs.writeFileSync(
          filePath,
          this.objectToCSV(reportData.details.length ? reportData.details : [reportData.summary]),
        );
        break;
      case ReportFormat.JSON:
        fs.writeFileSync(
          filePath,
          JSON.stringify(
            { report: { name: report.name, kind: report.kind }, data: reportData },
            null,
            2,
          ),
        );
        break;
      default:
        throw new Error(`Unsupported format: ${format}`);
    }

    return { filePath, fileName, fileSize: fs.statSync(filePath).size };
  }

  private subtitle(report: Report, reportData: ReportData, locale: string): string {
    const kind = getTemplateByType(report.kind)?.name ?? humanizeKey(report.kind);
    const fmt = (d: Date | string) =>
      new Date(d).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
    const { start, end } = reportData.metadata.dataRange;
    const period = `${fmt(start)} – ${fmt(end)}`;
    // A report still named after its template would just repeat the title.
    return kind === report.name ? period : `${kind}  ·  ${period}`;
  }

  private exportToPDF(
    report: Report,
    reportData: ReportData,
    filePath: string,
    money: ReturnType<typeof moneyFormat>,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 40, bufferPages: true });
      const stream = fs.createWriteStream(filePath);
      stream.on('finish', resolve);
      stream.on('error', reject);
      doc.pipe(stream);
      try {
        renderReportPdf(doc, {
          title: report.name,
          subtitle: this.subtitle(report, reportData, money.locale),
          data: reportData,
          formatMoney: money.pdfSafe,
          locale: money.locale,
        });
        doc.end();
      } catch (error) {
        doc.end();
        reject(error);
      }
    });
  }

  private async exportToExcel(
    report: Report,
    reportData: ReportData,
    filePath: string,
    money: ReturnType<typeof moneyFormat>,
  ): Promise<void> {
    const moneyNumFmt = money.excelNumFmt;
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Vitta';
    workbook.created = new Date();

    // Summary: title, period, then one figure per row.
    const summary = workbook.addWorksheet('Summary', { views: [{ showGridLines: false }] });
    summary.columns = [{ width: 34 }, { width: 22 }];
    summary.addRow([report.name]).font = { size: 16, bold: true };
    summary.addRow([this.subtitle(report, reportData, money.locale)]).font = {
      color: { argb: 'FF64748B' },
    };
    summary.addRow([]);
    for (const [key, value] of Object.entries(reportData.summary)) {
      if (value === null || value === undefined) continue;
      const row = summary.addRow([humanizeKey(key), value]);
      row.getCell(1).font = { color: { argb: 'FF64748B' } };
      row.getCell(2).font = { bold: true };
      this.applyNumFmt(row.getCell(2), key, value, moneyNumFmt);
    }
    if (reportData.review) {
      const { score, rating, highlights, suggestions } = reportData.review;
      summary.addRow([]);
      summary.addRow(['Financial health', `${score}/100 · ${rating}`]).font = { bold: true };
      highlights.forEach((line) => summary.addRow([`• ${line}`]));
      summary.addRow([]);
      summary.addRow(['What to do next']).font = { bold: true };
      suggestions.forEach((line) => summary.addRow([`• ${line}`]));
    }

    if (reportData.details.length)
      this.addTableSheet(workbook, 'Details', reportData.details, moneyNumFmt);
    if (reportData.expenses?.length) {
      this.addTableSheet(workbook, 'Expenses', reportData.expenses, moneyNumFmt);
    }

    await workbook.xlsx.writeFile(filePath);
  }

  /** A filterable table: styled header, frozen, number formats per column, sized to content. */
  private addTableSheet(
    workbook: ExcelJS.Workbook,
    name: string,
    rows: Record<string, unknown>[],
    moneyNumFmt: string,
  ) {
    const sheet = workbook.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
    const keys = Object.keys(rows[0]).filter((k) => k !== 'id');
    const header = sheet.addRow(keys.map(humanizeKey));
    header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } };

    rows.forEach((item, i) => {
      const row = sheet.addRow(
        keys.map((k) =>
          reportValueKind(k, item[k]) === 'date' ? new Date(item[k] as string) : item[k],
        ),
      );
      keys.forEach((k, c) => this.applyNumFmt(row.getCell(c + 1), k, item[k], moneyNumFmt));
      if (i % 2 === 1)
        row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SOFT_FILL } };
    });

    sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: keys.length } };
    sheet.columns.forEach((column, c) => {
      const longest = Math.max(
        humanizeKey(keys[c]).length,
        ...rows.slice(0, 200).map((r) => String(r[keys[c]] ?? '').length),
      );
      column.width = Math.min(48, Math.max(10, longest + 2));
    });
  }

  private applyNumFmt(cell: ExcelJS.Cell, key: string, value: unknown, moneyNumFmt: string) {
    switch (reportValueKind(key, value)) {
      case 'money':
        cell.numFmt = moneyNumFmt;
        break;
      case 'percent':
        cell.value = (value as number) / 100;
        cell.numFmt = '0.0%';
        break;
      case 'count':
        cell.numFmt = '#,##0';
        break;
      case 'date':
        cell.numFmt = 'dd mmm yyyy';
        break;
    }
  }

  private objectToCSV(data: Record<string, unknown>[]): string {
    if (data.length === 0) return '';
    const headers = Object.keys(data[0]);
    const escape = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    return [
      headers.map(escape).join(','),
      ...data.map((row) => headers.map((h) => escape(row[h])).join(',')),
    ].join('\n');
  }

  async deleteReportFile(filePath: string): Promise<void> {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        this.logger.log(`Deleted report file: ${filePath}`);
      }
    } catch (error) {
      this.logger.error(`Failed to delete report file: ${filePath}`, error);
    }
  }
}
