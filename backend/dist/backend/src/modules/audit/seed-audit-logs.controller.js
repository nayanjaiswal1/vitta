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
exports.SeedAuditLogsController = void 0;
const common_1 = require("@nestjs/common");
const audit_service_1 = require("./audit.service");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const entities_1 = require("../../database/entities");
let SeedAuditLogsController = class SeedAuditLogsController {
    constructor(auditService) {
        this.auditService = auditService;
    }
    async seedLogs(req) {
        const userId = req.user.userId;
        const sampleLogs = [
            {
                userId,
                action: entities_1.AuditAction.CREATE,
                entityType: 'Transaction',
                entityId: '123e4567-e89b-12d3-a456-426614174000',
                description: 'Created new transaction for groceries',
                oldValues: null,
                newValues: {
                    amount: 150.5,
                    description: 'Groceries at Whole Foods',
                    category: 'Food & Dining',
                    date: new Date('2026-01-28'),
                },
            },
            {
                userId,
                action: entities_1.AuditAction.UPDATE,
                entityType: 'Transaction',
                entityId: '123e4567-e89b-12d3-a456-426614174000',
                description: 'Updated transaction amount',
                oldValues: { amount: 150.5 },
                newValues: { amount: 165.75 },
            },
            {
                userId,
                action: entities_1.AuditAction.CREATE,
                entityType: 'Transaction',
                entityId: '223e4567-e89b-12d3-a456-426614174001',
                description: 'Created new transaction for utilities',
                oldValues: null,
                newValues: {
                    amount: 89.99,
                    description: 'Electric bill payment',
                    category: 'Utilities',
                    date: new Date('2026-01-27'),
                },
            },
            {
                userId,
                action: entities_1.AuditAction.CREATE,
                entityType: 'Account',
                entityId: '323e4567-e89b-12d3-a456-426614174002',
                description: 'Created new savings account',
                oldValues: null,
                newValues: {
                    name: 'Emergency Fund',
                    type: 'savings',
                    balance: 5000.0,
                },
            },
            {
                userId,
                action: entities_1.AuditAction.UPDATE,
                entityType: 'Account',
                entityId: '323e4567-e89b-12d3-a456-426614174002',
                description: 'Updated account balance',
                oldValues: { balance: 5000.0 },
                newValues: { balance: 5500.0 },
            },
            {
                userId,
                action: entities_1.AuditAction.CREATE,
                entityType: 'Budget',
                entityId: '423e4567-e89b-12d3-a456-426614174003',
                description: 'Created monthly food budget',
                oldValues: null,
                newValues: {
                    category: 'Food & Dining',
                    amount: 600.0,
                    period: 'monthly',
                },
            },
            {
                userId,
                action: entities_1.AuditAction.UPDATE,
                entityType: 'Budget',
                entityId: '423e4567-e89b-12d3-a456-426614174003',
                description: 'Increased food budget',
                oldValues: { amount: 600.0 },
                newValues: { amount: 700.0 },
            },
            {
                userId,
                action: entities_1.AuditAction.CREATE,
                entityType: 'Category',
                entityId: '523e4567-e89b-12d3-a456-426614174004',
                description: 'Created new category',
                oldValues: null,
                newValues: {
                    name: 'Online Shopping',
                    type: 'expense',
                    icon: 'shopping-cart',
                },
            },
            {
                userId,
                action: entities_1.AuditAction.LOGIN,
                entityType: 'User',
                entityId: userId,
                description: 'User logged in',
                oldValues: null,
                newValues: null,
                ipAddress: '192.168.1.100',
                userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
            },
            {
                userId,
                action: entities_1.AuditAction.EXPORT,
                entityType: 'Transaction',
                entityId: null,
                description: 'Exported transactions to CSV',
                oldValues: null,
                newValues: {
                    format: 'csv',
                    dateRange: '2026-01-01 to 2026-01-31',
                    count: 145,
                },
            },
            {
                userId,
                action: entities_1.AuditAction.DELETE,
                entityType: 'Transaction',
                entityId: '623e4567-e89b-12d3-a456-426614174005',
                description: 'Deleted duplicate transaction',
                oldValues: {
                    amount: 25.0,
                    description: 'Coffee shop',
                    category: 'Food & Dining',
                },
                newValues: null,
            },
            {
                userId,
                action: entities_1.AuditAction.CREATE,
                entityType: 'Transaction',
                entityId: '723e4567-e89b-12d3-a456-426614174006',
                description: 'Created transaction for coffee',
                oldValues: null,
                newValues: {
                    amount: 5.5,
                    description: 'Starbucks',
                    category: 'Food & Dining',
                },
            },
            {
                userId,
                action: entities_1.AuditAction.UPDATE,
                entityType: 'Account',
                entityId: '323e4567-e89b-12d3-a456-426614174002',
                description: 'Updated account name',
                oldValues: { name: 'Emergency Fund' },
                newValues: { name: 'Emergency Savings' },
            },
            {
                userId,
                action: entities_1.AuditAction.CREATE,
                entityType: 'Budget',
                entityId: '823e4567-e89b-12d3-a456-426614174007',
                description: 'Created transportation budget',
                oldValues: null,
                newValues: {
                    category: 'Transportation',
                    amount: 200.0,
                    period: 'monthly',
                },
            },
        ];
        for (const logData of sampleLogs) {
            await this.auditService.createAuditLog({
                ...logData,
                ipAddress: logData.ipAddress || req.ip,
                userAgent: logData.userAgent || req.headers['user-agent'],
            });
        }
        return {
            message: `Successfully created ${sampleLogs.length} sample audit logs`,
            count: sampleLogs.length,
        };
    }
};
exports.SeedAuditLogsController = SeedAuditLogsController;
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SeedAuditLogsController.prototype, "seedLogs", null);
exports.SeedAuditLogsController = SeedAuditLogsController = __decorate([
    (0, common_1.Controller)('audit/seed'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __metadata("design:paramtypes", [audit_service_1.AuditService])
], SeedAuditLogsController);
//# sourceMappingURL=seed-audit-logs.controller.js.map