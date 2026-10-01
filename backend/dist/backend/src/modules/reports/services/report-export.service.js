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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var ReportExportService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportExportService = void 0;
const common_1 = require("@nestjs/common");
const pdfkit_1 = __importDefault(require("pdfkit"));
const exceljs_1 = __importDefault(require("exceljs"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const entities_1 = require("../../../database/entities");
let ReportExportService = ReportExportService_1 = class ReportExportService {
    constructor() {
        this.logger = new common_1.Logger(ReportExportService_1.name);
        this.uploadDir = path.join(process.cwd(), 'uploads', 'reports');
        if (!fs.existsSync(this.uploadDir)) {
            fs.mkdirSync(this.uploadDir, { recursive: true });
        }
    }
    async exportReport(report, reportData, format) {
        this.logger.log(`Exporting report ${report.id} in format: ${format}`);
        let filePath;
        let fileName;
        switch (format) {
            case entities_1.ReportFormat.PDF:
                const pdfResult = await this.exportToPDF(report, reportData);
                filePath = pdfResult.filePath;
                fileName = pdfResult.fileName;
                break;
            case entities_1.ReportFormat.EXCEL:
                const excelResult = await this.exportToExcel(report, reportData);
                filePath = excelResult.filePath;
                fileName = excelResult.fileName;
                break;
            case entities_1.ReportFormat.CSV:
                const csvResult = await this.exportToCSV(report, reportData);
                filePath = csvResult.filePath;
                fileName = csvResult.fileName;
                break;
            case entities_1.ReportFormat.JSON:
                const jsonResult = await this.exportToJSON(report, reportData);
                filePath = jsonResult.filePath;
                fileName = jsonResult.fileName;
                break;
            default:
                throw new Error(`Unsupported format: ${format}`);
        }
        const stats = fs.statSync(filePath);
        const fileSize = stats.size;
        return { filePath, fileName, fileSize };
    }
    async exportToPDF(report, reportData) {
        const fileName = `${report.name.replace(/\s+/g, '_')}_${Date.now()}.pdf`;
        const filePath = path.join(this.uploadDir, fileName);
        return new Promise((resolve, reject) => {
            try {
                const doc = new pdfkit_1.default({ margin: 50 });
                const stream = fs.createWriteStream(filePath);
                doc.pipe(stream);
                doc.fontSize(20).text(report.name, { align: 'center' });
                doc.moveDown();
                doc.fontSize(12).text(`Generated: ${reportData.metadata.generatedAt.toLocaleString()}`, {
                    align: 'center',
                });
                doc.text(`Period: ${reportData.metadata.dataRange.start.toLocaleDateString()} - ${reportData.metadata.dataRange.end.toLocaleDateString()}`, { align: 'center' });
                doc.moveDown(2);
                doc.fontSize(16).text('Summary', { underline: true });
                doc.moveDown();
                doc.fontSize(12);
                Object.entries(reportData.summary).forEach(([key, value]) => {
                    const formattedKey = key
                        .replace(/([A-Z])/g, ' $1')
                        .replace(/^./, (str) => str.toUpperCase());
                    const formattedValue = typeof value === 'number' ? this.formatNumber(value) : value;
                    doc.text(`${formattedKey}: ${formattedValue}`);
                });
                doc.moveDown(2);
                if (reportData.review) {
                    const { score, rating, highlights, suggestions } = reportData.review;
                    doc.fontSize(16).text('Financial Health', { underline: true });
                    doc.moveDown();
                    doc.fontSize(12).text(`Score: ${score}/100 (${rating})`);
                    highlights.forEach((line) => doc.text(`• ${line}`));
                    doc.moveDown();
                    doc.fontSize(14).text('Suggestions');
                    doc.fontSize(12);
                    suggestions.forEach((line) => doc.text(`• ${line}`));
                    doc.moveDown(2);
                }
                if (reportData.details && reportData.details.length > 0) {
                    doc.fontSize(16).text('Details', { underline: true });
                    doc.moveDown();
                    doc.fontSize(10);
                    const details = Array.isArray(reportData.details)
                        ? reportData.details
                        : [reportData.details];
                    details.slice(0, 20).forEach((item, index) => {
                        if (index > 0 && index % 5 === 0) {
                            doc.addPage();
                            doc.fontSize(10);
                        }
                        if (typeof item === 'object' && !Array.isArray(item)) {
                            Object.entries(item).forEach(([key, value]) => {
                                const formattedKey = key
                                    .replace(/([A-Z])/g, ' $1')
                                    .replace(/^./, (str) => str.toUpperCase());
                                const formattedValue = typeof value === 'number' ? this.formatNumber(value) : value;
                                doc.text(`  ${formattedKey}: ${formattedValue}`);
                            });
                            doc.moveDown(0.5);
                        }
                    });
                    if (details.length > 20) {
                        doc.moveDown();
                        doc.text(`... and ${details.length - 20} more items`);
                    }
                }
                doc
                    .fontSize(8)
                    .text(`Report generated by Finance Management System`, 50, doc.page.height - 50, {
                    align: 'center',
                });
                doc.end();
                stream.on('finish', () => {
                    resolve({ filePath, fileName });
                });
                stream.on('error', (error) => {
                    reject(error);
                });
            }
            catch (error) {
                reject(error);
            }
        });
    }
    async exportToExcel(report, reportData) {
        const fileName = `${report.name.replace(/\s+/g, '_')}_${Date.now()}.xlsx`;
        const filePath = path.join(this.uploadDir, fileName);
        const workbook = new exceljs_1.default.Workbook();
        workbook.creator = 'Finance Management System';
        workbook.created = new Date();
        const summarySheet = workbook.addWorksheet('Summary');
        summarySheet.mergeCells('A1:B1');
        const titleCell = summarySheet.getCell('A1');
        titleCell.value = report.name;
        titleCell.font = { size: 16, bold: true };
        titleCell.alignment = { horizontal: 'center' };
        summarySheet.getCell('A2').value = 'Generated:';
        summarySheet.getCell('B2').value = reportData.metadata.generatedAt.toLocaleString();
        summarySheet.getCell('A3').value = 'Period:';
        summarySheet.getCell('B3').value =
            `${reportData.metadata.dataRange.start.toLocaleDateString()} - ${reportData.metadata.dataRange.end.toLocaleDateString()}`;
        summarySheet.getCell('A4').value = 'Records:';
        summarySheet.getCell('B4').value = reportData.metadata.recordCount;
        let row = 6;
        summarySheet.getCell(`A${row}`).value = 'Summary';
        summarySheet.getCell(`A${row}`).font = { bold: true, size: 14 };
        row += 2;
        Object.entries(reportData.summary).forEach(([key, value]) => {
            const formattedKey = key.replace(/([A-Z])/g, ' $1').replace(/^./, (str) => str.toUpperCase());
            summarySheet.getCell(`A${row}`).value = formattedKey;
            summarySheet.getCell(`B${row}`).value = value;
            if (typeof value === 'number') {
                summarySheet.getCell(`B${row}`).numFmt = '#,##0.00';
            }
            row++;
        });
        summarySheet.columns = [{ width: 30 }, { width: 20 }];
        if (reportData.details && reportData.details.length > 0) {
            const detailsSheet = workbook.addWorksheet('Details');
            const details = Array.isArray(reportData.details) ? reportData.details : [reportData.details];
            if (details.length > 0 && typeof details[0] === 'object') {
                const headers = Object.keys(details[0]);
                const headerRow = detailsSheet.addRow(headers.map((h) => h.replace(/([A-Z])/g, ' $1').replace(/^./, (str) => str.toUpperCase())));
                headerRow.font = { bold: true };
                headerRow.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFE0E0E0' },
                };
                details.forEach((item) => {
                    const rowData = headers.map((header) => {
                        const value = item[header];
                        return value instanceof Date ? value.toLocaleDateString() : value;
                    });
                    detailsSheet.addRow(rowData);
                });
                detailsSheet.columns = headers.map(() => ({ width: 15 }));
            }
        }
        await workbook.xlsx.writeFile(filePath);
        return { filePath, fileName };
    }
    async exportToCSV(report, reportData) {
        const fileName = `${report.name.replace(/\s+/g, '_')}_${Date.now()}.csv`;
        const filePath = path.join(this.uploadDir, fileName);
        const details = Array.isArray(reportData.details) ? reportData.details : [reportData.details];
        if (details.length === 0 || typeof details[0] !== 'object') {
            const csvContent = this.objectToCSV([reportData.summary]);
            fs.writeFileSync(filePath, csvContent);
        }
        else {
            const csvContent = this.objectToCSV(details);
            fs.writeFileSync(filePath, csvContent);
        }
        return { filePath, fileName };
    }
    async exportToJSON(report, reportData) {
        const fileName = `${report.name.replace(/\s+/g, '_')}_${Date.now()}.json`;
        const filePath = path.join(this.uploadDir, fileName);
        const jsonData = {
            report: {
                name: report.name,
                kind: report.kind,
            },
            data: reportData,
        };
        fs.writeFileSync(filePath, JSON.stringify(jsonData, null, 2));
        return { filePath, fileName };
    }
    objectToCSV(data) {
        if (data.length === 0)
            return '';
        const headers = Object.keys(data[0]);
        const csvRows = [headers.join(',')];
        for (const row of data) {
            const values = headers.map((header) => {
                const value = row[header];
                const escaped = ('' + value).replace(/"/g, '""');
                return `"${escaped}"`;
            });
            csvRows.push(values.join(','));
        }
        return csvRows.join('\n');
    }
    formatNumber(num) {
        return new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(num);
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
    __metadata("design:paramtypes", [])
], ReportExportService);
