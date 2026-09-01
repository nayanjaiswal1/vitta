import { StreamableFile } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { CreateReportDto } from './dto/create-report.dto';
import { UpdateReportDto } from './dto/update-report.dto';
import { GenerateReportDto } from './dto/generate-report.dto';
import { QueryReportsDto } from './dto/query-reports.dto';
import { Response } from 'express';
export declare class ReportsController {
    private readonly reportsService;
    constructor(reportsService: ReportsService);
    create(createReportDto: CreateReportDto, req: any): Promise<import("../../database/entities").Report>;
    findAll(query: QueryReportsDto, req: any): Promise<{
        reports: import("../../database/entities").Report[];
        total: number;
    }>;
    getTemplates(): any[];
    getTemplate(type: string): any;
    createFromTemplate(type: string, name: string, req: any): Promise<import("../../database/entities").Report>;
    findOne(id: string, req: any): Promise<import("../../database/entities").Report>;
    update(id: string, updateReportDto: UpdateReportDto, req: any): Promise<import("../../database/entities").Report>;
    remove(id: string, req: any): Promise<void>;
    duplicate(id: string, req: any): Promise<import("../../database/entities").Report>;
    generateReport(id: string, generateReportDto: GenerateReportDto, req: any): Promise<import("../../database/entities").GeneratedReport>;
    previewReport(id: string, req: any): Promise<any>;
    getGeneratedReports(id: string, req: any): Promise<import("../../database/entities").GeneratedReport[]>;
    getGeneratedReport(id: string, req: any): Promise<import("../../database/entities").GeneratedReport>;
    downloadGeneratedReport(id: string, req: any, res: Response): Promise<StreamableFile>;
    deleteGeneratedReport(id: string, req: any): Promise<void>;
    private getContentType;
}
