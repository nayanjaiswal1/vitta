import { Response } from 'express';
import { ExportService } from './export.service';
import { ExportTransactionsDto } from './dto/export-transactions.dto';
import { ExportBudgetsDto } from './dto/export-budgets.dto';
import { ExportAnalyticsDto } from './dto/export-analytics.dto';
export declare class ExportController {
    private readonly exportService;
    constructor(exportService: ExportService);
    exportTransactionsCSV(req: any, filters: ExportTransactionsDto, res: Response): Promise<void>;
    exportTransactionsExcel(req: any, filters: ExportTransactionsDto, res: Response): Promise<void>;
    exportTransactionsPDF(req: any, filters: ExportTransactionsDto, res: Response): Promise<void>;
    exportBudgetsCSV(req: any, filters: ExportBudgetsDto, res: Response): Promise<void>;
    exportBudgetsExcel(req: any, filters: ExportBudgetsDto, res: Response): Promise<void>;
    exportBudgetsPDF(req: any, filters: ExportBudgetsDto, res: Response): Promise<void>;
    exportAnalyticsCSV(req: any, filters: ExportAnalyticsDto, res: Response): Promise<void>;
    exportAnalyticsPDF(req: any, filters: ExportAnalyticsDto, res: Response): Promise<void>;
    exportAccountsCSV(req: any, res: Response): Promise<void>;
    exportAccountsPDF(req: any, res: Response): Promise<void>;
}
