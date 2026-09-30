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
var SplitwiseCronService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SplitwiseCronService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const bull_1 = require("@nestjs/bull");
const entities_1 = require("../../database/entities");
let SplitwiseCronService = SplitwiseCronService_1 = class SplitwiseCronService {
    constructor(connectionRepository, queue) {
        this.connectionRepository = connectionRepository;
        this.queue = queue;
        this.logger = new common_1.Logger(SplitwiseCronService_1.name);
    }
    async enqueueAllActiveSyncs() {
        const connections = await this.connectionRepository.find({
            where: { provider: entities_1.OAuthProvider.SPLITWISE, isActive: true },
        });
        for (const connection of connections) {
            await this.queue.add('sync-user', { userId: connection.userId });
        }
        if (connections.length > 0) {
            this.logger.log(`Enqueued Splitwise sync for ${connections.length} connection(s)`);
        }
    }
};
exports.SplitwiseCronService = SplitwiseCronService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_30_MINUTES),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SplitwiseCronService.prototype, "enqueueAllActiveSyncs", null);
exports.SplitwiseCronService = SplitwiseCronService = SplitwiseCronService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.OAuthConnection)),
    __param(1, (0, bull_1.InjectQueue)('splitwise')),
    __metadata("design:paramtypes", [typeorm_2.Repository, Object])
], SplitwiseCronService);
//# sourceMappingURL=splitwise-cron.service.js.map