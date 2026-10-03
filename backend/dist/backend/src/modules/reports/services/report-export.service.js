"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var ReportExportService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportExportService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const pdfkit_1 = __importDefault(require("pdfkit"));
const exceljs_1 = __importDefault(require("exceljs"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const entities_1 = require("../../../database/entities");
const format_1 = require("../../../../../shared/reports/format");
const report_pdf_1 = require("./report-pdf");
const report_templates_1 = require("../templates/report-templates");
const DEFAULT_CURRENCY = 'INR';
const HEADER_FILL = 'FF0D9488';
const SOFT_FILL = 'FFF1F5F9';
const EXTENSION = {
    [entities_1.ReportFormat.PDF]: 'pdf',
    [entities_1.ReportFormat.EXCEL]: 'xlsx',
    [entities_1.ReportFormat.CSV]: 'csv',
    [entities_1.ReportFormat.JSON]: 'json',
};
function moneyFormat(currency) {
    const locale = currency === 'INR' ? 'en-IN' : 'en-US';
    const intl = new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        currencyDisplay: 'narrowSymbol',
        maximumFractionDigits: 2,
    });
    const pdfSafe = (n) => intl
        .formatToParts(n)
        .map((p) => p.type === 'currency' && /[^\u0000-ÿ€]/.test(p.value) ? `${currency} ` : p.value)
        .join('')
        .trim();
    const symbol = intl.formatToParts(0).find((p) => p.type === 'currency')?.value ?? currency;
    return { locale, pdfSafe, excelNumFmt: `"${symbol}"#,##0.00;[Red]-"${symbol}"#,##0.00` };
}
let ReportExportService = ReportExportService_1 = class ReportExportService {
    constructor(userSettingRepository) {
        this.userSettingRepository = userSettingRepository;
        this.logger = new common_1.Logger(ReportExportService_1.name);
        this.uploadDir = path.join(process.cwd(), 'uploads', 'reports');
        if (!fs.existsSync(this.uploadDir)) {
            fs.mkdirSync(this.uploadDir, { recursive: true });
        }
    }
    async exportReport(report, reportData, format) {
        this.logger.log(`Exporting report ${report.id} in format: ${format}`);
        const fileName = `${report.name.replace(/[^\w-]+/g, '_')}_${Date.now()}.${EXTENSION[format]}`;
        const filePath = path.join(this.uploadDir, fileName);
        const settings = await this.userSettingRepository.findOne({ where: { userId: report.userId } });
        const money = moneyFormat(settings?.currency || DEFAULT_CURRENCY);
        switch (format) {
            case entities_1.ReportFormat.PDF:
                await this.exportToPDF(report, reportData, filePath, money);
                break;
            case entities_1.ReportFormat.EXCEL:
                await this.exportToExcel(report, reportData, filePath, money);
                break;
            case entities_1.ReportFormat.CSV:
                fs.writeFileSync(filePath, this.objectToCSV(reportData.details.length ? reportData.details : [reportData.summary]));
                break;
            case entities_1.ReportFormat.JSON:
                fs.writeFileSync(filePath, JSON.stringify({ report: { name: report.name, kind: report.kind }, data: reportData }, null, 2));
                break;
            default:
                throw new Error(`Unsupported format: ${format}`);
        }
        return { filePath, fileName, fileSize: fs.statSync(filePath).size };
    }
    subtitle(report, reportData, locale) {
        const kind = (0, report_templates_1.getTemplateByType)(report.kind)?.name ?? (0, format_1.humanizeKey)(report.kind);
        const fmt = (d) => new Date(d).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
        const { start, end } = reportData.metadata.dataRange;
        const period = `${fmt(start)} – ${fmt(end)}`;
        return kind === report.name ? period : `${kind}  ·  ${period}`;
    }
    exportToPDF(report, reportData, filePath, money) {
        return new Promise((resolve, reject) => {
            const doc = new pdfkit_1.default({ size: 'A4', margin: 40, bufferPages: true });
            const stream = fs.createWriteStream(filePath);
            stream.on('finish', resolve);
            stream.on('error', reject);
            doc.pipe(stream);
            try {
                (0, report_pdf_1.renderReportPdf)(doc, {
                    title: report.name,
                    subtitle: this.subtitle(report, reportData, money.locale),
                    data: reportData,
                    formatMoney: money.pdfSafe,
                    locale: money.locale,
                });
                doc.end();
            }
            catch (error) {
                doc.end();
                reject(error);
            }
        });
    }
    async exportToExcel(report, reportData, filePath, money) {
        const moneyNumFmt = money.excelNumFmt;
        const workbook = new exceljs_1.default.Workbook();
        workbook.creator = 'FMS';
        workbook.created = new Date();
        const summary = workbook.addWorksheet('Summary', { views: [{ showGridLines: false }] });
        summary.columns = [{ width: 34 }, { width: 22 }];
        summary.addRow([report.name]).font = { size: 16, bold: true };
        summary.addRow([this.subtitle(report, reportData, money.locale)]).font = {
            color: { argb: 'FF64748B' },
        };
        summary.addRow([]);
        for (const [key, value] of Object.entries(reportData.summary)) {
            if (value === null || value === undefined)
                continue;
            const row = summary.addRow([(0, format_1.humanizeKey)(key), value]);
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
    addTableSheet(workbook, name, rows, moneyNumFmt) {
        const sheet = workbook.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
        const keys = Object.keys(rows[0]).filter((k) => k !== 'id');
        const header = sheet.addRow(keys.map(format_1.humanizeKey));
        header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } };
        rows.forEach((item, i) => {
            const row = sheet.addRow(keys.map((k) => (0, format_1.reportValueKind)(k, item[k]) === 'date' ? new Date(item[k]) : item[k]));
            keys.forEach((k, c) => this.applyNumFmt(row.getCell(c + 1), k, item[k], moneyNumFmt));
            if (i % 2 === 1)
                row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SOFT_FILL } };
        });
        sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: keys.length } };
        sheet.columns.forEach((column, c) => {
            const longest = Math.max((0, format_1.humanizeKey)(keys[c]).length, ...rows.slice(0, 200).map((r) => String(r[keys[c]] ?? '').length));
            column.width = Math.min(48, Math.max(10, longest + 2));
        });
    }
    applyNumFmt(cell, key, value, moneyNumFmt) {
        switch ((0, format_1.reportValueKind)(key, value)) {
            case 'money':
                cell.numFmt = moneyNumFmt;
                break;
            case 'percent':
                cell.value = value / 100;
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
    objectToCSV(data) {
        if (data.length === 0)
            return '';
        const headers = Object.keys(data[0]);
        const escape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
        return [
            headers.map(escape).join(','),
            ...data.map((row) => headers.map((h) => escape(row[h])).join(',')),
        ].join('\n');
    }
    async deleteReportFile(filePath) {
        try {
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
                this.logger.log(`Deleted report file: ${filePath}`);
            }
        }
        catch (error) {
            this.logger.error(`Failed to delete report file: ${filePath}`, error);
        }
    }
};
exports.ReportExportService = ReportExportService;
exports.ReportExportService = ReportExportService = ReportExportService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.UserSetting)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], ReportExportService);
