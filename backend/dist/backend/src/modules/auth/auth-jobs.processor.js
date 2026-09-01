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
var AuthJobsProcessor_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthJobsProcessor = exports.AUTH_JOBS_QUEUE = void 0;
const bull_1 = require("@nestjs/bull");
const common_1 = require("@nestjs/common");
const auth_service_1 = require("./auth.service");
exports.AUTH_JOBS_QUEUE = 'auth-jobs';
let AuthJobsProcessor = AuthJobsProcessor_1 = class AuthJobsProcessor {
    constructor(authService) {
        this.authService = authService;
        this.logger = new common_1.Logger(AuthJobsProcessor_1.name);
    }
    async handleDemoUserCleanup(job) {
        const { userId } = job.data;
        this.logger.log(`Processing demo user cleanup for user ${userId}`);
        try {
            await this.authService.deleteDemoUser(userId);
            this.logger.log(`Successfully cleaned up demo user ${userId}`);
            return { success: true };
        }
        catch (error) {
            this.logger.error(`Failed to cleanup demo user ${userId}`, error instanceof Error ? error.stack : String(error));
            throw error;
        }
    }
};
exports.AuthJobsProcessor = AuthJobsProcessor;
__decorate([
    (0, bull_1.Process)('demo-user-cleanup'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthJobsProcessor.prototype, "handleDemoUserCleanup", null);
exports.AuthJobsProcessor = AuthJobsProcessor = AuthJobsProcessor_1 = __decorate([
    (0, bull_1.Processor)(exports.AUTH_JOBS_QUEUE),
    __metadata("design:paramtypes", [auth_service_1.AuthService])
], AuthJobsProcessor);
//# sourceMappingURL=auth-jobs.processor.js.map