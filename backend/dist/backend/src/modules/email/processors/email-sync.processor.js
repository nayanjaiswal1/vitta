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
var EmailSyncProcessor_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailSyncProcessor = void 0;
const bull_1 = require("@nestjs/bull");
const common_1 = require("@nestjs/common");
const email_service_1 = require("../email.service");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../../database/entities");
const notifications_service_1 = require("../../notifications/notifications.service");
const metrics_service_1 = require("../../../common/services/metrics.service");
let EmailSyncProcessor = EmailSyncProcessor_1 = class EmailSyncProcessor {
    constructor(emailService, emailConnectionRepository, notificationsService, metrics) {
        this.emailService = emailService;
        this.emailConnectionRepository = emailConnectionRepository;
        this.notificationsService = notificationsService;
        this.metrics = metrics;
        this.logger = new common_1.Logger(EmailSyncProcessor_1.name);
    }
    async handleEmailSync(job) {
        const { userId, connectionId, notifyUser = true } = job.data;
        const startTime = Date.now();
        this.logger.log(`Processing email sync for user ${userId}${connectionId ? ` connection ${connectionId}` : ' (all connections)'}`);
        try {
            this.metrics?.incrementCounter('email_sync_started', 1, { userId });
            let connections;
            if (connectionId) {
                const connection = await this.emailConnectionRepository.findOne({
                    where: { id: connectionId, userId },
                });
                if (!connection) {
                    throw new Error(`Email connection ${connectionId} not found`);
                }
                connections = [connection];
            }
            else {
                connections = await this.emailConnectionRepository.find({
                    where: {
                        userId,
                        status: entities_1.EmailConnectionStatus.CONNECTED,
                    },
                });
            }
            if (connections.length === 0) {
                this.logger.log(`No active email connections found for user ${userId}`);
                return {
                    success: true,
                    message: 'No active email connections to sync',
                    connectionsProcessed: 0,
                };
            }
            const results = [];
            let totalTransactions = 0;
            let totalEmails = 0;
            for (const connection of connections) {
                try {
                    if (!connection.preferences?.parseTransactions && !connectionId) {
                        this.logger.debug(`Skipping connection ${connection.id} - parseTransactions disabled`);
                        continue;
                    }
                    this.logger.log(`Syncing connection ${connection.id} (${connection.email})`);
                    const result = await this.emailService.syncEmails(userId, {
                        connectionId: connection.id,
                    });
                    results.push({
                        connectionId: connection.id,
                        email: connection.email,
                        ...result,
                    });
                    totalTransactions += result.transactionsSaved || 0;
                    totalEmails += result.emailsProcessed || 0;
                    this.logger.log(`Sync completed for ${connection.email}: ${result.emailsProcessed} emails, ${result.transactionsSaved} transactions`);
                }
                catch (error) {
                    this.logger.error(`Failed to sync connection ${connection.id}`, error.stack);
                    results.push({
                        connectionId: connection.id,
                        email: connection.email,
                        success: false,
                        error: error.message,
                    });
                }
            }
            const summary = {
                success: true,
                connectionsProcessed: results.length,
                totalEmailsProcessed: totalEmails,
                totalTransactionsSaved: totalTransactions,
                results,
                notifyUser,
            };
            const duration = Date.now() - startTime;
            this.metrics?.recordDuration('email_sync_duration', duration, { userId });
            this.metrics?.incrementCounter('email_sync_success', 1, { userId });
            this.metrics?.recordGauge('emails_processed', totalEmails, { userId });
            this.metrics?.recordGauge('transactions_created', totalTransactions, { userId });
            this.metrics?.recordGauge('connections_processed', results.length, { userId });
            this.logger.log(`Email sync completed for user ${userId}: ${totalEmails} emails, ${totalTransactions} transactions (${duration}ms)`);
            if (notifyUser && totalTransactions > 0) {
                this.logger.log(`Notification: ${totalTransactions} new transaction(s) extracted from email for user ${userId}`);
                try {
                    await this.notificationsService.create(userId, {
                        title: 'New Transactions from Email',
                        message: `${totalTransactions} new transaction(s) have been extracted from your emails`,
                        type: entities_1.NotificationKind.EMAIL_SYNC_COMPLETED,
                        data: {
                            transactionCount: totalTransactions,
                            emailsProcessed: totalEmails,
                            connectionsProcessed: results.length,
                        },
                        link: '/transactions',
                    });
                    this.logger.log(`Notification sent to user ${userId}`);
                }
                catch (error) {
                    this.logger.error(`Failed to send notification to user ${userId}:`, error);
                }
            }
            return summary;
        }
        catch (error) {
            const duration = Date.now() - startTime;
            this.metrics?.incrementCounter('email_sync_failure', 1, { userId });
            this.metrics?.recordError('email_sync_error', error, { userId });
            this.metrics?.recordDuration('email_sync_duration', duration, { userId, status: 'failed' });
            this.logger.error(`Email sync job failed for user ${userId}`, error.stack);
            throw error;
        }
    }
    async handleSingleConnectionSync(job) {
        const { userId, connectionId } = job.data;
        if (!connectionId) {
            throw new Error('Connection ID is required for single connection sync');
        }
        this.logger.log(`Processing single connection sync: ${connectionId}`);
        try {
            const result = await this.emailService.syncEmails(userId, { connectionId });
            this.logger.log(`Single connection sync completed: ${result.emailsProcessed} emails, ${result.transactionsSaved} transactions`);
            return {
                success: true,
                ...result,
            };
        }
        catch (error) {
            this.logger.error(`Single connection sync failed for ${connectionId}`, error.stack);
            throw error;
        }
    }
};
exports.EmailSyncProcessor = EmailSyncProcessor;
__decorate([
    (0, bull_1.Process)('sync-emails'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], EmailSyncProcessor.prototype, "handleEmailSync", null);
__decorate([
    (0, bull_1.Process)('sync-single-connection'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], EmailSyncProcessor.prototype, "handleSingleConnectionSync", null);
exports.EmailSyncProcessor = EmailSyncProcessor = EmailSyncProcessor_1 = __decorate([
    (0, bull_1.Processor)('email'),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.EmailConnection)),
    __param(3, (0, common_1.Optional)()),
    __metadata("design:paramtypes", [email_service_1.EmailService,
        typeorm_2.Repository,
        notifications_service_1.NotificationsService,
        metrics_service_1.MetricsService])
], EmailSyncProcessor);
//# sourceMappingURL=email-sync.processor.js.map