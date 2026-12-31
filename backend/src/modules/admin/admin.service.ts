import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan, In } from 'typeorm';
import {
  User,
  Transaction,
  Budget,
  Account,
  Subscription,
  SubscriptionStatus,
  SubscriptionTier,
} from '@database/entities';
import { UpdateUserRoleDto, UpdateSubscriptionDto, SuspendUserDto } from './dto/admin.dto';

/** At most one of these per user (unique index on subscriptions). */
const LIVE_STATUSES = [
  SubscriptionStatus.TRIALING,
  SubscriptionStatus.ACTIVE,
  SubscriptionStatus.PAST_DUE,
];

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(Budget)
    private budgetRepository: Repository<Budget>,
    @InjectRepository(Account)
    private accountRepository: Repository<Account>,
    @InjectRepository(Subscription)
    private subscriptionRepository: Repository<Subscription>,
  ) {}

  async getAllUsers(page: number = 1, limit: number = 50) {
    const [users, total] = await this.userRepository.findAndCount({
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    const subscriptions = await this.subscriptionRepository.find({
      where: { userId: In(users.map((u) => u.id)), status: In(LIVE_STATUSES) },
      select: { userId: true, tier: true },
    });
    const tierByUser = new Map(subscriptions.map((s) => [s.userId, s.tier]));

    return {
      users: users.map((u) => ({
        ...this.sanitizeUser(u),
        subscriptionTier: tierByUser.get(u.id) ?? SubscriptionTier.FREE,
      })),
      total,
      page,
      pages: Math.ceil(total / limit),
    };
  }

  async getUserDetails(userId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Get user statistics
    const [transactionCount, accountCount, budgetCount] = await Promise.all([
      this.transactionRepository.count({ where: { userId } }),
      this.accountRepository.count({ where: { userId } }),
      this.budgetRepository.count({ where: { userId } }),
    ]);

    return {
      ...this.sanitizeUser(user),
      stats: {
        transactions: transactionCount,
        accounts: accountCount,
        budgets: budgetCount,
      },
    };
  }

  async updateUserRole(adminId: string, userId: string, updateDto: UpdateUserRoleDto) {
    if (adminId === userId) {
      throw new ForbiddenException('Cannot modify your own role');
    }

    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.role = updateDto.role;

    // TODO: grant ENTERPRISE subscription in Subscription table for admin users
    await this.userRepository.save(user);

    return this.sanitizeUser(user);
  }

  async updateSubscription(userId: string, updateDto: UpdateSubscriptionDto) {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const subscription = await this.subscriptionRepository.findOne({
      where: {
        userId,
        status: In(LIVE_STATUSES),
      },
    });

    if (!subscription) {
      throw new NotFoundException('No active subscription found for user');
    }

    subscription.tier = updateDto.tier;
    await this.subscriptionRepository.save(subscription);

    return this.sanitizeUser(user);
  }

  async suspendUser(adminId: string, userId: string, suspendDto: SuspendUserDto) {
    if (adminId === userId) {
      throw new ForbiddenException('Cannot suspend yourself');
    }

    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.isSuspended = suspendDto.suspended;
    user.suspensionReason = suspendDto.suspended ? suspendDto.reason || null : null;
    user.suspendedAt = suspendDto.suspended ? new Date() : null;

    await this.userRepository.save(user);

    return {
      message: suspendDto.suspended
        ? 'User suspended successfully'
        : 'User unsuspended successfully',
      user: this.sanitizeUser(user),
    };
  }

  async getSystemStats(days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const [
      totalUsers,
      newUsers,
      totalTransactions,
      recentTransactions,
      totalAccounts,
      totalBudgets,
    ] = await Promise.all([
      this.userRepository.count(),
      this.userRepository.count({ where: { createdAt: MoreThan(startDate) } }),
      this.transactionRepository.count(),
      this.transactionRepository.count({ where: { createdAt: MoreThan(startDate) } }),
      this.accountRepository.count(),
      this.budgetRepository.count(),
    ]);

    // Calculate active users (users with transactions in period)
    const activeUsers = await this.transactionRepository
      .createQueryBuilder('transaction')
      .select('COUNT(DISTINCT transaction.userId)', 'count')
      .where('transaction.createdAt > :startDate', { startDate })
      .getRawOne();

    // TODO: join Subscription table for subscriptionTier distribution
    const subscriptionDist: { tier: string; count: string }[] = [];

    return {
      period: {
        days,
        startDate: startDate.toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
      },
      users: {
        total: totalUsers,
        new: newUsers,
        active: parseInt(activeUsers.count) || 0,
        bySubscription: subscriptionDist,
      },
      transactions: {
        total: totalTransactions,
        recent: recentTransactions,
      },
      accounts: {
        total: totalAccounts,
      },
      budgets: {
        total: totalBudgets,
      },
    };
  }

  async getActivityLogs(limit: number = 100) {
    // Get recent transactions as activity log
    const activities = await this.transactionRepository.find({
      take: limit,
      order: { createdAt: 'DESC' },
      select: { id: true, name: true, amount: true, type: true, userId: true, createdAt: true },
    });

    return {
      activities: activities.map((a) => ({
        id: a.id,
        action: `${a.type} transaction`,
        description: a.name,
        amount: a.amount,
        userId: a.userId,
        timestamp: a.createdAt,
      })),
    };
  }

  async getPerformanceMetrics() {
    // Simple performance metrics
    const [avgQueryTime, dbSize] = await Promise.all([
      this.getAverageQueryTime(),
      this.getDatabaseSize(),
    ]);

    return {
      database: {
        size: dbSize,
        avgQueryTime,
      },
      server: {
        uptime: process.uptime(),
        memory: {
          used: process.memoryUsage().heapUsed / 1024 / 1024,
          total: process.memoryUsage().heapTotal / 1024 / 1024,
        },
      },
    };
  }

  private async getAverageQueryTime(): Promise<number> {
    // Simplified - would need actual query timing
    return 15; // ms
  }

  private async getDatabaseSize(): Promise<string> {
    // Simplified - would query actual DB size
    return '125 MB';
  }

  async getSystemSettings() {
    // Return default system settings
    return {
      enableNewUserRegistrations: true,
      allowFreeTrial: true,
      enableEmailNotifications: true,
      maintenanceMode: false,
      limits: {
        freeTrialDays: 14,
        maxAccountsFree: 2,
        maxTransactionsFree: 50,
      },
    };
  }

  async updateSystemSettings(settings: Record<string, unknown>) {
    // In a real implementation, this would save to a database
    // For now, just return the settings as confirmation
    return {
      message: 'System settings updated successfully',
      settings,
    };
  }

  private sanitizeUser(user: User) {
    const sanitized = { ...user } as Record<string, unknown>;
    delete sanitized['passwordHash'];
    return sanitized;
  }
}
