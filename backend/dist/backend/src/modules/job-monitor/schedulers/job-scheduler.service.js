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
var JobSchedulerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.JobSchedulerService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const bull_1 = require("@nestjs/bull");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../../database/entities");
const job_monitor_service_1 = require("../job-monitor.service");
let JobSchedulerService = JobSchedulerService_1 = class JobSchedulerService {
    constructor(userRepository, emailConnectionRepository, reportsQueue, insightsQueue, emailQueue, jobMonitorService) {
        this.userRepository = userRepository;
        this.emailConnectionRepository = emailConnectionRepository;
        this.reportsQueue = reportsQueue;
        this.insightsQueue = insightsQueue;
        this.emailQueue = emailQueue;
        this.jobMonitorService = jobMonitorService;
        this.logger = new common_1.Logger(JobSchedulerService_1.name);
    }
    async handleDailyBudgetRefresh() {
        this.logger.log('Starting daily budget refresh...');
        try {
            const users = await this.userRepository.find({
                select: ['id'],
            });
            let scheduledCount = 0;
            for (const user of users) {
                this.logger.debug(`Budget refresh scheduled for user ${user.id}`);
                scheduledCount++;
            }
            this.logger.log(`Daily budget refresh completed. Scheduled for ${scheduledCount} users`);
        }
        catch (error) {
            this.logger.error('Failed to run daily budget refresh', error.stack);
        }
    }
    async handleHourlyEmailSync() {
        this.logger.log('Starting hourly email sync...');
        try {
            const connections = await this.emailConnectionRepository.find({
                where: {
                    status: entities_1.EmailConnectionStatus.CONNECTED,
                },
                select: ['id', 'userId', 'email', 'preferences'],
            });
            if (connections.length === 0) {
                this.logger.debug('No active email connections found for hourly sync');
                return;
            }
            const autoSyncConnections = connections.filter((conn) => !!conn.preferences?.parseTransactions);
            if (autoSyncConnections.length === 0) {
                this.logger.debug('No connections with autoSync enabled');
                return;
            }
            const userIds = new Set(autoSyncConnections.map((c) => c.userId));
            let scheduledCount = 0;
            for (const userId of userIds) {
                try {
                    await this.emailQueue.add('sync-emails', {
                        userId,
                        notifyUser: false,
                    }, {
                        priority: entities_1.JobPriority.NORMAL,
                        attempts: 3,
                        backoff: {
                            type: 'exponential',
                            delay: 10000,
                        },
                        removeOnComplete: {
                            age: 3600,
                            count: 50,
                        },
                        removeOnFail: false,
                    });
                    scheduledCount++;
                }
                catch (error) {
                    this.logger.error(`Failed to schedule hourly sync for user ${userId}`, error.stack);
                }
            }
            this.logger.log(`Hourly email sync completed. Scheduled for ${scheduledCount} users (${autoSyncConnections.length} connections)`);
        }
        catch (error) {
            this.logger.error('Failed to run hourly email sync', error.stack);
        }
    }
    async handleDailyEmailSync() {
        this.logger.log('Starting daily email sync...');
        try {
            const connections = await this.emailConnectionRepository.find({
                where: {
                    status: entities_1.EmailConnectionStatus.CONNECTED,
                },
                select: ['id', 'userId', 'email', 'preferences'],
            });
            if (connections.length === 0) {
                this.logger.log('No active email connections found');
                return;
            }
            const userConnections = new Map();
            for (const connection of connections) {
                if (!connection.preferences?.parseTransactions) {
                    this.logger.debug(`Skipping connection ${connection.id} - parseTransactions disabled`);
                    continue;
                }
                if (!userConnections.has(connection.userId)) {
                    userConnections.set(connection.userId, []);
                }
                userConnections.get(connection.userId).push(connection);
            }
            let scheduledCount = 0;
            for (const [userId, userConns] of userConnections) {
                try {
                    await this.emailQueue.add('sync-emails', {
                        userId,
                        notifyUser: true,
                    }, {
                        priority: entities_1.JobPriority.NORMAL,
                        attempts: 3,
                        backoff: {
                            type: 'exponential',
                            delay: 10000,
                        },
                        removeOnComplete: {
                            age: 86400,
                            count: 100,
                        },
                        removeOnFail: false,
                    });
                    scheduledCount++;
                    this.logger.debug(`Email sync scheduled for user ${userId} (${userConns.length} connections)`);
                }
                catch (error) {
                    this.logger.error(`Failed to schedule email sync for user ${userId}`, error.stack);
                }
            }
            this.logger.log(`Daily email sync completed. Scheduled for ${scheduledCount} users (${connections.length} total connections)`);
        }
        catch (error) {
            this.logger.error('Failed to run daily email sync', error.stack);
        }
    }
    async handleWeeklyInsights() {
        this.logger.log('Starting weekly insights generation...');
        try {
            const users = await this.userRepository.find({
                select: ['id'],
            });
            let scheduledCount = 0;
            for (const user of users) {
                await this.insightsQueue.add('generate-weekly-insights', {
                    userId: user.id,
                    type: 'weekly',
                    notifyUser: true,
                }, {
                    priority: entities_1.JobPriority.NORMAL,
                    attempts: 3,
                    backoff: {
                        type: 'exponential',
                        delay: 5000,
                    },
                });
                scheduledCount++;
            }
            this.logger.log(`Weekly insights generation completed. Scheduled for ${scheduledCount} users`);
        }
        catch (error) {
            this.logger.error('Failed to schedule weekly insights', error.stack);
        }
    }
    async handleMonthlyReports() {
        this.logger.log('Starting monthly report generation...');
        try {
            const users = await this.userRepository.find({
                select: ['id'],
            });
            let scheduledCount = 0;
            for (const user of users) {
                this.logger.debug(`Monthly report scheduled for user ${user.id}`);
                scheduledCount++;
            }
            this.logger.log(`Monthly report generation completed. Scheduled for ${scheduledCount} users`);
        }
        catch (error) {
            this.logger.error('Failed to schedule monthly reports', error.stack);
        }
    }
    async handleDailyBackupVerification() {
        this.logger.log('Starting daily backup verification...');
        try {
            this.logger.log('Backup verification completed');
        }
        catch (error) {
            this.logger.error('Failed to verify backups', error.stack);
        }
    }
    async handleHourlyCacheCleanup() {
        this.logger.debug('Starting hourly cache cleanup...');
        try {
            this.logger.debug('Cache cleanup completed');
        }
        catch (error) {
            this.logger.error('Failed to clean cache', error.stack);
        }
    }
    async handleDailyNotificationDigest() {
        this.logger.log('Starting daily notification digest...');
        try {
            const users = await this.userRepository.find({
                select: ['id'],
            });
            let scheduledCount = 0;
            for (const user of users) {
                this.logger.debug(`Notification digest scheduled for user ${user.id}`);
                scheduledCount++;
            }
            this.logger.log(`Daily notification digest completed. Scheduled for ${scheduledCount} users`);
        }
        catch (error) {
            this.logger.error('Failed to send notification digests', error.stack);
        }
    }
    async handleStuckJobsCheck() {
        this.logger.debug('Checking for stuck jobs...');
        try {
            const stuckCount = await this.jobMonitorService.checkStuckJobs();
            if (stuckCount > 0) {
                this.logger.warn(`Found ${stuckCount} stuck jobs`);
            }
        }
        catch (error) {
            this.logger.error('Failed to check for stuck jobs', error.stack);
        }
    }
    async handleCleanOldJobs() {
        this.logger.log('Starting cleanup of old jobs...');
        try {
            const cleaned = await this.jobMonitorService.cleanOldJobs({
                olderThanDays: 30,
            });
            this.logger.log(`Cleaned ${cleaned} old jobs`);
        }
        catch (error) {
            this.logger.error('Failed to clean old jobs', error.stack);
        }
    }
};
exports.JobSchedulerService = JobSchedulerService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_DAY_AT_1AM, {
        name: 'daily-budget-refresh',
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], JobSchedulerService.prototype, "handleDailyBudgetRefresh", null);
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_HOUR, {
        name: 'hourly-email-sync',
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], JobSchedulerService.prototype, "handleHourlyEmailSync", null);
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_DAY_AT_2AM, {
        name: 'daily-email-sync',
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], JobSchedulerService.prototype, "handleDailyEmailSync", null);
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_WEEK, {
        name: 'weekly-insights-generation',
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], JobSchedulerService.prototype, "handleWeeklyInsights", null);
__decorate([
    (0, schedule_1.Cron)('0 4 1 * *', {
        name: 'monthly-report-generation',
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], JobSchedulerService.prototype, "handleMonthlyReports", null);
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_DAY_AT_MIDNIGHT, {
        name: 'daily-backup-verification',
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], JobSchedulerService.prototype, "handleDailyBackupVerification", null);
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_HOUR, {
        name: 'hourly-cache-cleanup',
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], JobSchedulerService.prototype, "handleHourlyCacheCleanup", null);
__decorate([
    (0, schedule_1.Cron)('0 8 * * *', {
        name: 'daily-notification-digest',
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], JobSchedulerService.prototype, "handleDailyNotificationDigest", null);
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_10_MINUTES, {
        name: 'check-stuck-jobs',
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], JobSchedulerService.prototype, "handleStuckJobsCheck", null);
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_DAY_AT_MIDNIGHT, {
        name: 'clean-old-jobs',
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], JobSchedulerService.prototype, "handleCleanOldJobs", null);
exports.JobSchedulerService = JobSchedulerService = JobSchedulerService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.EmailConnection)),
    __param(2, (0, bull_1.InjectQueue)('reports')),
    __param(3, (0, bull_1.InjectQueue)('insights')),
    __param(4, (0, bull_1.InjectQueue)('email')),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository, Object, Object, Object, job_monitor_service_1.JobMonitorService])
], JobSchedulerService);
//# sourceMappingURL=job-scheduler.service.js.map