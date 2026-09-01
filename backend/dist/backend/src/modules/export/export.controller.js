"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExportController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const export_service_1 = require("./export.service");
const export_transactions_dto_1 = require("./dto/export-transactions.dto");
const export_budgets_dto_1 = require("./dto/export-budgets.dto");
const export_analytics_dto_1 = require("./dto/export-analytics.dto");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const throttler_1 = require("@nestjs/throttler");
let ExportController = class ExportController {
    constructor(exportService) {
        this.exportService = exportService;
    }
    async exportTransactionsCSV(req, filters, res) {
        try {
            const { buffer, filename } = await this.exportService.exportTransactionsCSV(req.user.userId, filters);
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.setHeader('Content-Length', buffer.length);
            res.send(buffer);
        }
        catch (error) {
            throw new common_1.HttpException('Failed to export transactions to CSV', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async exportTransactionsExcel(req, filters, res) {
        try {
            const { buffer, filename } = await this.exportService.exportTransactionsExcel(req.user.userId, filters);
            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.setHeader('Content-Length', buffer.length);
            res.send(buffer);
        }
        catch (error) {
            throw new common_1.HttpException('Failed to export transactions to Excel', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async exportTransactionsPDF(req, filters, res) {
        try {
            const { buffer, filename } = await this.exportService.exportTransactionsPDF(req.user.userId, filters);
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.setHeader('Content-Length', buffer.length);
            res.send(buffer);
        }
        catch (error) {
            throw new common_1.HttpException('Failed to export transactions to PDF', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async exportBudgetsCSV(req, filters, res) {
        try {
            const { buffer, filename } = await this.exportService.exportBudgetsCSV(req.user.userId, filters);
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.setHeader('Content-Length', buffer.length);
            res.send(buffer);
        }
        catch (error) {
            throw new common_1.HttpException('Failed to export budgets to CSV', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async exportBudgetsExcel(req, filters, res) {
        try {
            const { buffer, filename } = await this.exportService.exportBudgetsExcel(req.user.userId, filters);
            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.setHeader('Content-Length', buffer.length);
            res.send(buffer);
        }
        catch (error) {
            throw new common_1.HttpException('Failed to export budgets to Excel', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async exportBudgetsPDF(req, filters, res) {
        try {
            const { buffer, filename } = await this.exportService.exportBudgetsPDF(req.user.userId, filters);
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.setHeader('Content-Length', buffer.length);
            res.send(buffer);
        }
        catch (error) {
            throw new common_1.HttpException('Failed to export budgets to PDF', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async exportAnalyticsCSV(req, filters, res) {
        try {
            const { buffer, filename } = await this.exportService.exportAnalyticsCSV(req.user.userId, filters);
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.setHeader('Content-Length', buffer.length);
            res.send(buffer);
        }
        catch (error) {
            throw new common_1.HttpException('Failed to export analytics to CSV', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async exportAnalyticsPDF(req, filters, res) {
        try {
            const { buffer, filename } = await this.exportService.exportAnalyticsPDF(req.user.userId, filters);
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.setHeader('Content-Length', buffer.length);
            res.send(buffer);
        }
        catch (error) {
            throw new common_1.HttpException('Failed to export analytics to PDF', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async exportAccountsCSV(req, res) {
        try {
            const { buffer, filename } = await this.exportService.exportAccountsCSV(req.user.userId);
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.setHeader('Content-Length', buffer.length);
            res.send(buffer);
        }
        catch (error) {
            throw new common_1.HttpException('Failed to export accounts to CSV', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async exportAccountsPDF(req, res) {
        try {
            const { buffer, filename } = await this.exportService.exportAccountsPDF(req.user.userId);
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.setHeader('Content-Length', buffer.length);
            res.send(buffer);
        }
        catch (error) {
            throw new common_1.HttpException('Failed to export accounts to PDF', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
};
exports.ExportController = ExportController;
__decorate([
    (0, common_1.Post)('transactions/csv'),
    (0, swagger_1.ApiOperation)({ summary: 'Export transactions to CSV' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'CSV file generated successfully' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, export_transactions_dto_1.ExportTransactionsDto, Object]),
    __metadata("design:returntype", Promise)
], ExportController.prototype, "exportTransactionsCSV", null);
__decorate([
    (0, common_1.Post)('transactions/excel'),
    (0, swagger_1.ApiOperation)({ summary: 'Export transactions to Excel' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Excel file generated successfully' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, export_transactions_dto_1.ExportTransactionsDto, Object]),
    __metadata("design:returntype", Promise)
], ExportController.prototype, "exportTransactionsExcel", null);
__decorate([
    (0, common_1.Post)('transactions/pdf'),
    (0, swagger_1.ApiOperation)({ summary: 'Export transactions to PDF' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'PDF file generated successfully' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, export_transactions_dto_1.ExportTransactionsDto, Object]),
    __metadata("design:returntype", Promise)
], ExportController.prototype, "exportTransactionsPDF", null);
__decorate([
    (0, common_1.Post)('budgets/csv'),
    (0, swagger_1.ApiOperation)({ summary: 'Export budgets to CSV' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'CSV file generated successfully' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, export_budgets_dto_1.ExportBudgetsDto, Object]),
    __metadata("design:returntype", Promise)
], ExportController.prototype, "exportBudgetsCSV", null);
__decorate([
    (0, common_1.Post)('budgets/excel'),
    (0, swagger_1.ApiOperation)({ summary: 'Export budgets to Excel' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Excel file generated successfully' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, export_budgets_dto_1.ExportBudgetsDto, Object]),
    __metadata("design:returntype", Promise)
], ExportController.prototype, "exportBudgetsExcel", null);
__decorate([
    (0, common_1.Post)('budgets/pdf'),
    (0, swagger_1.ApiOperation)({ summary: 'Export budgets to PDF' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'PDF file generated successfully' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, export_budgets_dto_1.ExportBudgetsDto, Object]),
    __metadata("design:returntype", Promise)
], ExportController.prototype, "exportBudgetsPDF", null);
__decorate([
    (0, common_1.Post)('analytics/csv'),
    (0, swagger_1.ApiOperation)({ summary: 'Export analytics data to CSV' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'CSV file generated successfully' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, export_analytics_dto_1.ExportAnalyticsDto, Object]),
    __metadata("design:returntype", Promise)
], ExportController.prototype, "exportAnalyticsCSV", null);
__decorate([
    (0, common_1.Post)('analytics/pdf'),
    (0, swagger_1.ApiOperation)({ summary: 'Export analytics report to PDF with charts' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'PDF file generated successfully' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, export_analytics_dto_1.ExportAnalyticsDto, Object]),
    __metadata("design:returntype", Promise)
], ExportController.prototype, "exportAnalyticsPDF", null);
__decorate([
    (0, common_1.Post)('accounts/csv'),
    (0, swagger_1.ApiOperation)({ summary: 'Export accounts summary to CSV' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'CSV file generated successfully' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ExportController.prototype, "exportAccountsCSV", null);
__decorate([
    (0, common_1.Post)('accounts/pdf'),
    (0, swagger_1.ApiOperation)({ summary: 'Export accounts report to PDF' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'PDF file generated successfully' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ExportController.prototype, "exportAccountsPDF", null);
exports.ExportController = ExportController = __decorate([
    (0, swagger_1.ApiTags)('Export'),
    (0, common_1.Controller)('export'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, throttler_1.Throttle)({ default: { limit: 10, ttl: 3600000 } }),
    __metadata("design:paramtypes", [export_service_1.ExportService])
], ExportController);
//# sourceMappingURL=export.controller.js.map