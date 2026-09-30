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
var SplitwiseSyncProcessor_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SplitwiseSyncProcessor = void 0;
const bull_1 = require("@nestjs/bull");
const common_1 = require("@nestjs/common");
const splitwise_sync_service_1 = require("../splitwise-sync.service");
let SplitwiseSyncProcessor = SplitwiseSyncProcessor_1 = class SplitwiseSyncProcessor {
    constructor(syncService) {
        this.syncService = syncService;
        this.logger = new common_1.Logger(SplitwiseSyncProcessor_1.name);
    }
    async handleSync(job) {
        const { userId } = job.data;
        try {
            const result = await this.syncService.syncUser(userId);
            this.logger.log(`Splitwise sync complete for user ${userId}: ${JSON.stringify(result)}`);
            return result;
        }
        catch (error) {
            this.logger.error(`Splitwise sync failed for user ${userId}: ${error.message}`);
            throw error;
        }
    }
};
exports.SplitwiseSyncProcessor = SplitwiseSyncProcessor;
__decorate([
    (0, bull_1.Process)('sync-user'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SplitwiseSyncProcessor.prototype, "handleSync", null);
exports.SplitwiseSyncProcessor = SplitwiseSyncProcessor = SplitwiseSyncProcessor_1 = __decorate([
    (0, bull_1.Processor)('splitwise'),
    __metadata("design:paramtypes", [splitwise_sync_service_1.SplitwiseSyncService])
], SplitwiseSyncProcessor);
//# sourceMappingURL=splitwise-sync.processor.js.map