import { Controller, Post, UseGuards, Request } from '@nestjs/common';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { AuditAction } from '@database/entities/audit-log.entity';

@Controller('audit/seed')
@UseGuards(JwtAuthGuard)
export class SeedAuditLogsController {
  constructor(private readonly auditService: AuditService) {}

  /**
   * POST /audit/seed - Seed sample audit logs for current user
   * This is a development/demo endpoint to populate audit logs
   */
  @Post()
  async seedLogs(@Request() req) {
    const userId = req.user.userId;

    const sampleLogs = [
      // Transaction logs
      {
        userId,
        action: AuditAction.CREATE,
        entityType: 'Transaction',
        entityId: '123e4567-e89b-12d3-a456-426614174000',
        description: 'Created new transaction for groceries',
        oldValues: null,
        newValues: {
          amount: 150.50,
          description: 'Groceries at Whole Foods',
          category: 'Food & Dining',
          date: new Date('2026-01-28'),
        },
      },
      {
        userId,
        action: AuditAction.UPDATE,
        entityType: 'Transaction',
        entityId: '123e4567-e89b-12d3-a456-426614174000',
        description: 'Updated transaction amount',
        oldValues: { amount: 150.50 },
        newValues: { amount: 165.75 },
      },
      {
        userId,
        action: AuditAction.CREATE,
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
      // Account logs
      {
        userId,
        action: AuditAction.CREATE,
        entityType: 'Account',
        entityId: '323e4567-e89b-12d3-a456-426614174002',
        description: 'Created new savings account',
        oldValues: null,
        newValues: {
          name: 'Emergency Fund',
          type: 'savings',
          balance: 5000.00,
        },
      },
      {
        userId,
        action: AuditAction.UPDATE,
        entityType: 'Account',
        entityId: '323e4567-e89b-12d3-a456-426614174002',
        description: 'Updated account balance',
        oldValues: { balance: 5000.00 },
        newValues: { balance: 5500.00 },
      },
      // Budget logs
      {
        userId,
        action: AuditAction.CREATE,
        entityType: 'Budget',
        entityId: '423e4567-e89b-12d3-a456-426614174003',
        description: 'Created monthly food budget',
        oldValues: null,
        newValues: {
          category: 'Food & Dining',
          amount: 600.00,
          period: 'monthly',
        },
      },
      {
        userId,
        action: AuditAction.UPDATE,
        entityType: 'Budget',
        entityId: '423e4567-e89b-12d3-a456-426614174003',
        description: 'Increased food budget',
        oldValues: { amount: 600.00 },
        newValues: { amount: 700.00 },
      },
      // Category logs
      {
        userId,
        action: AuditAction.CREATE,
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
      // Login logs
      {
        userId,
        action: AuditAction.LOGIN,
        entityType: 'User',
        entityId: userId,
        description: 'User logged in',
        oldValues: null,
        newValues: null,
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      },
      // Export log
      {
        userId,
        action: AuditAction.EXPORT,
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
      // Delete log
      {
        userId,
        action: AuditAction.DELETE,
        entityType: 'Transaction',
        entityId: '623e4567-e89b-12d3-a456-426614174005',
        description: 'Deleted duplicate transaction',
        oldValues: {
          amount: 25.00,
          description: 'Coffee shop',
          category: 'Food & Dining',
        },
        newValues: null,
      },
      // Recent logs
      {
        userId,
        action: AuditAction.CREATE,
        entityType: 'Transaction',
        entityId: '723e4567-e89b-12d3-a456-426614174006',
        description: 'Created transaction for coffee',
        oldValues: null,
        newValues: {
          amount: 5.50,
          description: 'Starbucks',
          category: 'Food & Dining',
        },
      },
      {
        userId,
        action: AuditAction.UPDATE,
        entityType: 'Account',
        entityId: '323e4567-e89b-12d3-a456-426614174002',
        description: 'Updated account name',
        oldValues: { name: 'Emergency Fund' },
        newValues: { name: 'Emergency Savings' },
      },
      {
        userId,
        action: AuditAction.CREATE,
        entityType: 'Budget',
        entityId: '823e4567-e89b-12d3-a456-426614174007',
        description: 'Created transportation budget',
        oldValues: null,
        newValues: {
          category: 'Transportation',
          amount: 200.00,
          period: 'monthly',
        },
      },
    ];

    // Create all sample logs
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
}
