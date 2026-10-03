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
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExportService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const date_fns_1 = require("date-fns");
const fastcsv = __importStar(require("fast-csv"));
const ExcelJS = __importStar(require("exceljs"));
const PDFDocument = require("pdfkit");
let ExportService = class ExportService {
    constructor(transactionRepository, budgetRepository, accountRepository) {
        this.transactionRepository = transactionRepository;
        this.budgetRepository = budgetRepository;
        this.accountRepository = accountRepository;
    }
    async exportTransactionsCSV(userId, filters) {
        const transactions = await this.getFilteredTransactions(userId, filters);
        const csvData = transactions.map((t) => ({
            Date: (0, date_fns_1.format)(new Date(t.date), 'yyyy-MM-dd'),
            Description: t.description,
            Category: t.category?.name || 'Uncategorized',
            Tags: t.tagLinks
                ?.map((tl) => tl.tag)
                .map((tag) => tag.name)
                .join(', ') || '',
            Account: t.account?.name || '',
            Type: t.type,
            Amount: t.type === entities_1.TransactionType.EXPENSE ? -Number(t.amount) : Number(t.amount),
            Currency: t.currency,
            Notes: t.notes || '',
        }));
        const buffer = await this.generateCSV(csvData);
        const filename = this.generateFilename('transactions', 'csv', filters.startDate, filters.endDate);
        return { buffer, filename };
    }
    async exportTransactionsExcel(userId, filters) {
        const transactions = await this.getFilteredTransactions(userId, filters);
        const workbook = new ExcelJS.Workbook();
        workbook.creator = 'AI-Based FMS';
        workbook.created = new Date();
        const transactionSheet = workbook.addWorksheet('Transactions');
        transactionSheet.columns = [
            { header: 'Date', key: 'date', width: 12 },
            { header: 'Description', key: 'description', width: 30 },
            { header: 'Category', key: 'category', width: 15 },
            { header: 'Tags', key: 'tags', width: 20 },
            { header: 'Account', key: 'account', width: 15 },
            { header: 'Type', key: 'type', width: 10 },
            { header: 'Amount', key: 'amount', width: 12 },
            { header: 'Currency', key: 'currency', width: 10 },
            { header: 'Notes', key: 'notes', width: 30 },
        ];
        transactionSheet.getRow(1).font = { bold: true };
        transactionSheet.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF4B5563' },
        };
        transactionSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
        transactions.forEach((t) => {
            transactionSheet.addRow({
                date: (0, date_fns_1.format)(new Date(t.date), 'yyyy-MM-dd'),
                description: t.description,
                category: t.category?.name || 'Uncategorized',
                tags: t.tagLinks
                    ?.map((tl) => tl.tag)
                    .map((tag) => tag.name)
                    .join(', ') || '',
                account: t.account?.name || '',
                type: t.type,
                amount: t.type === entities_1.TransactionType.EXPENSE ? -Number(t.amount) : Number(t.amount),
                currency: t.currency,
                notes: t.notes || '',
            });
        });
        transactionSheet.getColumn('amount').numFmt = '#,##0.00';
        transactionSheet.views = [{ state: 'frozen', ySplit: 1 }];
        transactionSheet.autoFilter = {
            from: { row: 1, column: 1 },
            to: { row: 1, column: 9 },
        };
        const summarySheet = workbook.addWorksheet('Summary');
        summarySheet.columns = [
            { header: 'Metric', key: 'metric', width: 25 },
            { header: 'Value', key: 'value', width: 20 },
        ];
        summarySheet.getRow(1).font = { bold: true };
        summarySheet.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF4B5563' },
        };
        summarySheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
        const totalIncome = transactions
            .filter((t) => t.type === entities_1.TransactionType.INCOME)
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const totalExpense = transactions
            .filter((t) => t.type === entities_1.TransactionType.EXPENSE)
            .reduce((sum, t) => sum + Number(t.amount), 0);
        summarySheet.addRow({ metric: 'Total Transactions', value: transactions.length });
        summarySheet.addRow({ metric: 'Total Income', value: totalIncome });
        summarySheet.addRow({ metric: 'Total Expense', value: totalExpense });
        summarySheet.addRow({ metric: 'Net Amount', value: totalIncome - totalExpense });
        summarySheet.getColumn('value').numFmt = '#,##0.00';
        const buffer = await workbook.xlsx.writeBuffer();
        const filename = this.generateFilename('transactions', 'xlsx', filters.startDate, filters.endDate);
        return { buffer: Buffer.from(buffer), filename };
    }
    async exportTransactionsPDF(userId, filters) {
        const transactions = await this.getFilteredTransactions(userId, filters);
        const doc = new PDFDocument({ margin: 50, size: 'A4', bufferPages: true });
        const chunks = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.fontSize(20).text('Transaction Report', { align: 'center' });
        doc.moveDown();
        doc
            .fontSize(10)
            .text(`Export Date: ${(0, date_fns_1.format)(new Date(), 'yyyy-MM-dd HH:mm:ss')}`, { align: 'center' });
        if (filters.startDate || filters.endDate) {
            const dateRange = `${filters.startDate || 'All'} to ${filters.endDate || 'All'}`;
            doc.text(`Date Range: ${dateRange}`, { align: 'center' });
        }
        doc.moveDown();
        doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
        doc.moveDown();
        const totalIncome = transactions
            .filter((t) => t.type === entities_1.TransactionType.INCOME)
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const totalExpense = transactions
            .filter((t) => t.type === entities_1.TransactionType.EXPENSE)
            .reduce((sum, t) => sum + Number(t.amount), 0);
        doc.fontSize(14).text('Summary', { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(10);
        doc.text(`Total Transactions: ${transactions.length}`);
        doc.text(`Total Income: $${totalIncome.toFixed(2)}`);
        doc.text(`Total Expense: $${totalExpense.toFixed(2)}`);
        doc.text(`Net Amount: $${(totalIncome - totalExpense).toFixed(2)}`);
        doc.moveDown();
        doc.fontSize(14).text('Transactions', { underline: true });
        doc.moveDown(0.5);
        const tableTop = doc.y;
        const itemHeight = 20;
        const pageHeight = doc.page.height - doc.page.margins.bottom;
        doc.fontSize(9).font('Helvetica-Bold');
        doc.text('Date', 50, tableTop, { width: 70 });
        doc.text('Description', 120, tableTop, { width: 120 });
        doc.text('Category', 240, tableTop, { width: 80 });
        doc.text('Type', 320, tableTop, { width: 60 });
        doc.text('Amount', 380, tableTop, { width: 80, align: 'right' });
        let y = tableTop + itemHeight;
        doc.font('Helvetica');
        transactions.slice(0, 100).forEach((transaction) => {
            if (y > pageHeight - 50) {
                doc.addPage();
                y = 50;
            }
            const amount = transaction.type === entities_1.TransactionType.EXPENSE
                ? -Number(transaction.amount)
                : Number(transaction.amount);
            doc.fontSize(8);
            doc.text((0, date_fns_1.format)(new Date(transaction.date), 'yyyy-MM-dd'), 50, y, { width: 70 });
            doc.text(transaction.description.substring(0, 20), 120, y, { width: 120 });
            doc.text(transaction.category?.name || 'N/A', 240, y, { width: 80 });
            doc.text(transaction.type, 320, y, { width: 60 });
            doc.text(`$${amount.toFixed(2)}`, 380, y, { width: 80, align: 'right' });
            y += itemHeight;
        });
        if (transactions.length > 100) {
            doc.moveDown();
            doc.fontSize(9).text(`Note: Showing first 100 of ${transactions.length} transactions`);
        }
        const pages = doc.bufferedPageRange();
        for (let i = 0; i < pages.count; i++) {
            doc.switchToPage(i);
            doc
                .fontSize(8)
                .text(`Page ${i + 1} of ${pages.count}`, 50, doc.page.height - 50, { align: 'center' });
        }
        doc.end();
        const buffer = await new Promise((resolve) => {
            doc.on('end', () => {
                resolve(Buffer.concat(chunks));
            });
        });
        const filename = this.generateFilename('transactions', 'pdf', filters.startDate, filters.endDate);
        return { buffer, filename };
    }
    async exportBudgetsCSV(userId, filters) {
        const budgets = await this.getFilteredBudgets(userId, filters);
        const csvData = budgets.map((b) => ({
            Name: b.name,
            Amount: Number(b.amount),
            Spent: 0,
            Remaining: Number(b.amount),
            PercentUsed: '0.00',
            Period: b.period,
            Type: b.scope,
            StartDate: (0, date_fns_1.format)(new Date(b.startDate), 'yyyy-MM-dd'),
            EndDate: (0, date_fns_1.format)(new Date(b.endDate), 'yyyy-MM-dd'),
            Status: b.isActive ? 'Active' : 'Inactive',
        }));
        const buffer = await this.generateCSV(csvData);
        const filename = this.generateFilename('budgets', 'csv', filters.startDate, filters.endDate);
        return { buffer, filename };
    }
    async exportBudgetsExcel(userId, filters) {
        const budgets = await this.getFilteredBudgets(userId, filters);
        const workbook = new ExcelJS.Workbook();
        workbook.creator = 'AI-Based FMS';
        workbook.created = new Date();
        const sheet = workbook.addWorksheet('Budgets');
        sheet.columns = [
            { header: 'Name', key: 'name', width: 25 },
            { header: 'Amount', key: 'amount', width: 12 },
            { header: 'Spent', key: 'spent', width: 12 },
            { header: 'Remaining', key: 'remaining', width: 12 },
            { header: 'Percent Used', key: 'percentUsed', width: 12 },
            { header: 'Period', key: 'period', width: 12 },
            { header: 'Type', key: 'type', width: 12 },
            { header: 'Start Date', key: 'startDate', width: 12 },
            { header: 'End Date', key: 'endDate', width: 12 },
            { header: 'Status', key: 'status', width: 10 },
        ];
        sheet.getRow(1).font = { bold: true };
        sheet.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF4B5563' },
        };
        sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
        budgets.forEach((b) => {
            const spent = 0;
            const amount = Number(b.amount);
            const remaining = amount - spent;
            const percentUsed = (spent / amount) * 100;
            sheet.addRow({
                name: b.name,
                amount: amount,
                spent: spent,
                remaining: remaining,
                percentUsed: percentUsed,
                period: b.period,
                type: b.scope,
                startDate: (0, date_fns_1.format)(new Date(b.startDate), 'yyyy-MM-dd'),
                endDate: (0, date_fns_1.format)(new Date(b.endDate), 'yyyy-MM-dd'),
                status: b.isActive ? 'Active' : 'Inactive',
            });
        });
        sheet.getColumn('amount').numFmt = '#,##0.00';
        sheet.getColumn('spent').numFmt = '#,##0.00';
        sheet.getColumn('remaining').numFmt = '#,##0.00';
        sheet.getColumn('percentUsed').numFmt = '0.00"%"';
        sheet.views = [{ state: 'frozen', ySplit: 1 }];
        sheet.autoFilter = {
            from: { row: 1, column: 1 },
            to: { row: 1, column: 10 },
        };
        const buffer = await workbook.xlsx.writeBuffer();
        const filename = this.generateFilename('budgets', 'xlsx', filters.startDate, filters.endDate);
        return { buffer: Buffer.from(buffer), filename };
    }
    async exportBudgetsPDF(userId, filters) {
        const budgets = await this.getFilteredBudgets(userId, filters);
        const doc = new PDFDocument({ margin: 50, size: 'A4', bufferPages: true });
        const chunks = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.fontSize(20).text('Budget Report', { align: 'center' });
        doc.moveDown();
        doc
            .fontSize(10)
            .text(`Export Date: ${(0, date_fns_1.format)(new Date(), 'yyyy-MM-dd HH:mm:ss')}`, { align: 'center' });
        doc.moveDown();
        doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
        doc.moveDown();
        const totalBudgeted = budgets.reduce((sum, b) => sum + Number(b.amount), 0);
        const totalSpent = 0;
        const activeBudgets = budgets.filter((b) => b.isActive).length;
        doc.fontSize(14).text('Summary', { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(10);
        doc.text(`Total Budgets: ${budgets.length}`);
        doc.text(`Active Budgets: ${activeBudgets}`);
        doc.text(`Total Budgeted: $${totalBudgeted.toFixed(2)}`);
        doc.text(`Total Spent: $${totalSpent.toFixed(2)}`);
        doc.text(`Total Remaining: $${(totalBudgeted - totalSpent).toFixed(2)}`);
        doc.moveDown();
        doc.fontSize(14).text('Budgets', { underline: true });
        doc.moveDown(0.5);
        const tableTop = doc.y;
        const itemHeight = 25;
        const pageHeight = doc.page.height - doc.page.margins.bottom;
        doc.fontSize(9).font('Helvetica-Bold');
        doc.text('Name', 50, tableTop, { width: 120 });
        doc.text('Amount', 170, tableTop, { width: 70, align: 'right' });
        doc.text('Spent', 240, tableTop, { width: 70, align: 'right' });
        doc.text('Remaining', 310, tableTop, { width: 70, align: 'right' });
        doc.text('Progress', 380, tableTop, { width: 70, align: 'right' });
        doc.text('Status', 450, tableTop, { width: 60 });
        let y = tableTop + itemHeight;
        doc.font('Helvetica');
        budgets.forEach((budget) => {
            if (y > pageHeight - 50) {
                doc.addPage();
                y = 50;
            }
            const amount = Number(budget.amount);
            const spent = 0;
            const remaining = amount - spent;
            const progress = ((spent / amount) * 100).toFixed(1);
            doc.fontSize(8);
            doc.text(budget.name.substring(0, 25), 50, y, { width: 120 });
            doc.text(`$${amount.toFixed(2)}`, 170, y, { width: 70, align: 'right' });
            doc.text(`$${spent.toFixed(2)}`, 240, y, { width: 70, align: 'right' });
            doc.text(`$${remaining.toFixed(2)}`, 310, y, { width: 70, align: 'right' });
            doc.text(`${progress}%`, 380, y, { width: 70, align: 'right' });
            doc.text(budget.isActive ? 'Active' : 'Inactive', 450, y, { width: 60 });
            y += itemHeight;
        });
        const pages = doc.bufferedPageRange();
        for (let i = 0; i < pages.count; i++) {
            doc.switchToPage(i);
            doc
                .fontSize(8)
                .text(`Page ${i + 1} of ${pages.count}`, 50, doc.page.height - 50, { align: 'center' });
        }
        doc.end();
        const buffer = await new Promise((resolve) => {
            doc.on('end', () => {
                resolve(Buffer.concat(chunks));
            });
        });
        const filename = this.generateFilename('budgets', 'pdf', filters.startDate, filters.endDate);
        return { buffer, filename };
    }
    async exportAnalyticsCSV(userId, filters) {
        const analytics = await this.getAnalyticsData(userId, filters);
        const csvData = [];
        csvData.push({ Section: 'Monthly Summary', Data: '' });
        analytics.monthlySummary.forEach((month) => {
            csvData.push({
                Month: month.month,
                Income: month.income,
                Expense: month.expense,
                Net: month.net,
            });
        });
        csvData.push({});
        csvData.push({ Section: 'Category Breakdown', Data: '' });
        analytics.categoryBreakdown.forEach((cat) => {
            csvData.push({
                Category: cat.name,
                Amount: cat.amount,
                Percentage: cat.percentage,
                Count: cat.count,
            });
        });
        const buffer = await this.generateCSV(csvData);
        const filename = this.generateFilename('analytics', 'csv', filters.startDate, filters.endDate);
        return { buffer, filename };
    }
    async exportAnalyticsPDF(userId, filters) {
        const analytics = await this.getAnalyticsData(userId, filters);
        const doc = new PDFDocument({ margin: 50, size: 'A4', bufferPages: true });
        const chunks = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.fontSize(20).text('Analytics Report', { align: 'center' });
        doc.moveDown();
        doc
            .fontSize(10)
            .text(`Export Date: ${(0, date_fns_1.format)(new Date(), 'yyyy-MM-dd HH:mm:ss')}`, { align: 'center' });
        if (filters.startDate || filters.endDate) {
            const dateRange = `${filters.startDate || 'All'} to ${filters.endDate || 'All'}`;
            doc.text(`Date Range: ${dateRange}`, { align: 'center' });
        }
        doc.moveDown();
        doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
        doc.moveDown();
        doc.fontSize(14).text('Overview', { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(10);
        doc.text(`Total Income: $${analytics.totalIncome.toFixed(2)}`);
        doc.text(`Total Expense: $${analytics.totalExpense.toFixed(2)}`);
        doc.text(`Net Amount: $${(analytics.totalIncome - analytics.totalExpense).toFixed(2)}`);
        doc.text(`Savings Rate: ${analytics.savingsRate.toFixed(2)}%`);
        doc.moveDown();
        doc.fontSize(14).text('Monthly Summary', { underline: true });
        doc.moveDown(0.5);
        const tableTop = doc.y;
        const itemHeight = 20;
        doc.fontSize(9).font('Helvetica-Bold');
        doc.text('Month', 50, tableTop, { width: 100 });
        doc.text('Income', 150, tableTop, { width: 100, align: 'right' });
        doc.text('Expense', 250, tableTop, { width: 100, align: 'right' });
        doc.text('Net', 350, tableTop, { width: 100, align: 'right' });
        let y = tableTop + itemHeight;
        doc.font('Helvetica');
        analytics.monthlySummary.forEach((month) => {
            doc.fontSize(8);
            doc.text(month.month, 50, y, { width: 100 });
            doc.text(`$${month.income.toFixed(2)}`, 150, y, { width: 100, align: 'right' });
            doc.text(`$${month.expense.toFixed(2)}`, 250, y, { width: 100, align: 'right' });
            doc.text(`$${month.net.toFixed(2)}`, 350, y, { width: 100, align: 'right' });
            y += itemHeight;
        });
        doc.moveDown(2);
        if (doc.y > doc.page.height - 200) {
            doc.addPage();
        }
        doc.fontSize(14).text('Category Breakdown', { underline: true });
        doc.moveDown(0.5);
        const catTableTop = doc.y;
        doc.fontSize(9).font('Helvetica-Bold');
        doc.text('Category', 50, catTableTop, { width: 150 });
        doc.text('Amount', 200, catTableTop, { width: 100, align: 'right' });
        doc.text('Percentage', 300, catTableTop, { width: 100, align: 'right' });
        doc.text('Transactions', 400, catTableTop, { width: 100, align: 'right' });
        y = catTableTop + itemHeight;
        doc.font('Helvetica');
        analytics.categoryBreakdown.slice(0, 15).forEach((cat) => {
            doc.fontSize(8);
            doc.text(cat.name, 50, y, { width: 150 });
            doc.text(`$${cat.amount.toFixed(2)}`, 200, y, { width: 100, align: 'right' });
            doc.text(`${cat.percentage.toFixed(1)}%`, 300, y, { width: 100, align: 'right' });
            doc.text(cat.count.toString(), 400, y, { width: 100, align: 'right' });
            y += itemHeight;
        });
        const pages = doc.bufferedPageRange();
        for (let i = 0; i < pages.count; i++) {
            doc.switchToPage(i);
            doc
                .fontSize(8)
                .text(`Page ${i + 1} of ${pages.count}`, 50, doc.page.height - 50, { align: 'center' });
        }
        doc.end();
        const buffer = await new Promise((resolve) => {
            doc.on('end', () => {
                resolve(Buffer.concat(chunks));
            });
        });
        const filename = this.generateFilename('analytics', 'pdf', filters.startDate, filters.endDate);
        return { buffer, filename };
    }
    async exportAccountsCSV(userId) {
        const accounts = await this.accountRepository.find({
            where: { userId },
            order: { name: 'ASC' },
        });
        const csvData = accounts.map((a) => ({
            Name: a.name,
            Type: a.type,
            Balance: Number(a.balance),
            Currency: a.currency,
            Status: a.isActive ? 'Active' : 'Inactive',
            'Include in Total': a.includeInTotal ? 'Yes' : 'No',
            'Bank Name': a.bankName || '',
            'Account Number': a.accountNumberLast4 || '',
        }));
        const buffer = await this.generateCSV(csvData);
        const filename = this.generateFilename('accounts', 'csv');
        return { buffer, filename };
    }
    async exportAccountsPDF(userId) {
        const accounts = await this.accountRepository.find({
            where: { userId },
            order: { name: 'ASC' },
        });
        const doc = new PDFDocument({ margin: 50, size: 'A4', bufferPages: true });
        const chunks = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.fontSize(20).text('Accounts Summary', { align: 'center' });
        doc.moveDown();
        doc
            .fontSize(10)
            .text(`Export Date: ${(0, date_fns_1.format)(new Date(), 'yyyy-MM-dd HH:mm:ss')}`, { align: 'center' });
        doc.moveDown();
        doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
        doc.moveDown();
        const totalBalance = accounts
            .filter((a) => a.includeInTotal)
            .reduce((sum, a) => sum + Number(a.balance), 0);
        const activeAccounts = accounts.filter((a) => a.isActive).length;
        doc.fontSize(14).text('Summary', { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(10);
        doc.text(`Total Accounts: ${accounts.length}`);
        doc.text(`Active Accounts: ${activeAccounts}`);
        doc.text(`Total Balance: $${totalBalance.toFixed(2)}`);
        doc.moveDown();
        doc.fontSize(14).text('Accounts', { underline: true });
        doc.moveDown(0.5);
        const tableTop = doc.y;
        const itemHeight = 20;
        doc.fontSize(9).font('Helvetica-Bold');
        doc.text('Name', 50, tableTop, { width: 120 });
        doc.text('Type', 170, tableTop, { width: 80 });
        doc.text('Balance', 250, tableTop, { width: 100, align: 'right' });
        doc.text('Currency', 350, tableTop, { width: 60 });
        doc.text('Status', 410, tableTop, { width: 60 });
        let y = tableTop + itemHeight;
        doc.font('Helvetica');
        accounts.forEach((account) => {
            doc.fontSize(8);
            doc.text(account.name, 50, y, { width: 120 });
            doc.text(account.type, 170, y, { width: 80 });
            doc.text(`$${Number(account.balance).toFixed(2)}`, 250, y, { width: 100, align: 'right' });
            doc.text(account.currency, 350, y, { width: 60 });
            doc.text(account.isActive ? 'Active' : 'Inactive', 410, y, { width: 60 });
            y += itemHeight;
            if (y > doc.page.height - 100) {
                doc.addPage();
                y = 50;
            }
        });
        const pages = doc.bufferedPageRange();
        for (let i = 0; i < pages.count; i++) {
            doc.switchToPage(i);
            doc
                .fontSize(8)
                .text(`Page ${i + 1} of ${pages.count}`, 50, doc.page.height - 50, { align: 'center' });
        }
        doc.end();
        const buffer = await new Promise((resolve) => {
            doc.on('end', () => {
                resolve(Buffer.concat(chunks));
            });
        });
        const filename = this.generateFilename('accounts', 'pdf');
        return { buffer, filename };
    }
    async getFilteredTransactions(userId, filters) {
        const where = { userId };
        if (filters.startDate && filters.endDate) {
            where.date = (0, typeorm_2.Between)(filters.startDate, filters.endDate);
        }
        else if (filters.startDate) {
            where.date = (0, typeorm_2.MoreThanOrEqual)(filters.startDate);
        }
        else if (filters.endDate) {
            where.date = (0, typeorm_2.LessThanOrEqual)(filters.endDate);
        }
        if (filters.type) {
            where.type = filters.type;
        }
        if (filters.accountIds && filters.accountIds.length > 0) {
            where.accountId = (0, typeorm_2.In)(filters.accountIds);
        }
        if (filters.categoryIds && filters.categoryIds.length > 0) {
            where.categoryId = (0, typeorm_2.In)(filters.categoryIds);
        }
        const queryBuilder = this.transactionRepository
            .createQueryBuilder('transaction')
            .leftJoinAndSelect('transaction.account', 'account')
            .leftJoinAndSelect('transaction.category', 'category')
            .leftJoinAndSelect('[] /* TODO: load via TransactionTag join */', 'tags')
            .where(where);
        if (filters.search) {
            queryBuilder.andWhere("(transaction.name ILIKE :search OR transaction.metadata->>'statementText' ILIKE :search)", {
                search: `%${filters.search}%`,
            });
        }
        if (filters.minAmount !== undefined) {
            queryBuilder.andWhere('transaction.amount >= :minAmount', {
                minAmount: filters.minAmount,
            });
        }
        if (filters.maxAmount !== undefined) {
            queryBuilder.andWhere('transaction.amount <= :maxAmount', {
                maxAmount: filters.maxAmount,
            });
        }
        if (filters.tagIds && filters.tagIds.length > 0) {
            queryBuilder.andWhere('tags.id IN (:...tagIds)', { tagIds: filters.tagIds });
        }
        const transactions = await queryBuilder
            .orderBy('transaction.date', 'DESC')
            .limit(10000)
            .getMany();
        return transactions;
    }
    async getFilteredBudgets(userId, filters) {
        const where = { userId };
        if (filters.startDate && filters.endDate) {
            where.startDate = (0, typeorm_2.Between)(filters.startDate, filters.endDate);
        }
        if (filters.activeOnly) {
            where.isActive = true;
        }
        const budgets = await this.budgetRepository.find({
            where,
            order: { name: 'ASC' },
        });
        if (filters.exceededOnly) {
            return budgets.filter((b) => Number(0) > Number(b.amount));
        }
        return budgets;
    }
    async getAnalyticsData(userId, filters) {
        let query = this.transactionRepository
            .createQueryBuilder('t')
            .where('t.userId = :userId', { userId })
            .andWhere('t.deletedAt IS NULL');
        if (filters.startDate && filters.endDate) {
            query = query.andWhere('t.date BETWEEN :startDate AND :endDate', {
                startDate: filters.startDate,
                endDate: filters.endDate,
            });
        }
        if (filters.accountId) {
            query = query.andWhere('t.accountId = :accountId', { accountId: filters.accountId });
        }
        const monthlyResults = await query
            .clone()
            .select("TO_CHAR(t.date, 'YYYY-MM')", 'month')
            .addSelect('t.type', 'type')
            .addSelect('SUM(CAST(t.amount AS DECIMAL))', 'total')
            .groupBy("TO_CHAR(t.date, 'YYYY-MM')")
            .addGroupBy('t.type')
            .orderBy("TO_CHAR(t.date, 'YYYY-MM')", 'ASC')
            .getRawMany();
        const monthlyMap = new Map();
        monthlyResults.forEach((row) => {
            const existing = monthlyMap.get(row.month) || { income: 0, expense: 0 };
            const amount = parseFloat(row.total);
            if (row.type === entities_1.TransactionType.INCOME) {
                existing.income = amount;
            }
            else if (row.type === entities_1.TransactionType.EXPENSE) {
                existing.expense = amount;
            }
            monthlyMap.set(row.month, existing);
        });
        const monthlySummary = Array.from(monthlyMap.entries()).map(([month, data]) => ({
            month,
            income: data.income,
            expense: data.expense,
            net: data.income - data.expense,
        }));
        const categoryResults = await query
            .clone()
            .leftJoin('t.category', 'c')
            .andWhere('t.type = :type', { type: entities_1.TransactionType.EXPENSE })
            .select('COALESCE(c.name, :uncategorized)', 'name')
            .addSelect('SUM(CAST(t.amount AS DECIMAL))', 'amount')
            .addSelect('COUNT(*)', 'count')
            .setParameter('uncategorized', 'Uncategorized')
            .groupBy('c.name')
            .getRawMany();
        const totalExpense = categoryResults.reduce((sum, cat) => sum + parseFloat(cat.amount), 0);
        const categoryBreakdown = categoryResults
            .map((cat) => ({
            name: cat.name,
            amount: parseFloat(cat.amount),
            count: parseInt(cat.count),
            percentage: totalExpense > 0 ? (parseFloat(cat.amount) / totalExpense) * 100 : 0,
        }))
            .sort((a, b) => b.amount - a.amount);
        const totalsResult = await query
            .clone()
            .select('t.type', 'type')
            .addSelect('SUM(CAST(t.amount AS DECIMAL))', 'total')
            .groupBy('t.type')
            .getRawMany();
        const totalIncome = totalsResult.find((r) => r.type === entities_1.TransactionType.INCOME)
            ?.total || 0;
        const totalExpenseCalc = totalsResult.find((r) => r.type === entities_1.TransactionType.EXPENSE)
            ?.total || 0;
        const savingsRate = totalIncome > 0
            ? ((parseFloat(totalIncome) - parseFloat(totalExpenseCalc)) / parseFloat(totalIncome)) * 100
            : 0;
        return {
            totalIncome,
            totalExpense: totalExpenseCalc,
            savingsRate,
            monthlySummary,
            categoryBreakdown,
        };
    }
    async generateCSV(data) {
        return new Promise((resolve, reject) => {
            const chunks = [];
            const stream = fastcsv.format({ headers: true, writeBOM: true });
            stream.on('data', (chunk) => chunks.push(chunk));
            stream.on('end', () => resolve(Buffer.concat(chunks)));
            stream.on('error', reject);
            data.forEach((row) => stream.write(row));
            stream.end();
        });
    }
    generateFilename(type, fileFormat, startDate, endDate) {
        const timestamp = (0, date_fns_1.format)(new Date(), 'yyyy-MM-dd_HHmmss');
        if (startDate && endDate) {
            return `${type}_${startDate}_to_${endDate}.${fileFormat}`;
        }
        else if (startDate) {
            return `${type}_from_${startDate}.${fileFormat}`;
        }
        else if (endDate) {
            return `${type}_until_${endDate}.${fileFormat}`;
        }
        return `${type}_${timestamp}.${fileFormat}`;
    }
};
exports.ExportService = ExportService;
exports.ExportService = ExportService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Budget)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Account)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], ExportService);
