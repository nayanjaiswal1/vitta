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
exports.BalanceSnapshotsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const balance_snapshots_service_1 = require("./balance-snapshots.service");
const balance_snapshot_dto_1 = require("./dto/balance-snapshot.dto");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
let BalanceSnapshotsController = class BalanceSnapshotsController {
    constructor(service) {
        this.service = service;
    }
    getMonthlyMatrix(userId, year, month) {
        return this.service.getMonthlyMatrix(userId, +year, +month);
    }
    upsertSnapshot(userId, dto) {
        return this.service.upsertSnapshot(userId, dto);
    }
    bulkUpsert(userId, dto) {
        return this.service.bulkUpsert(userId, dto);
    }
    calculateFromTransactions(userId, dto) {
        return this.service.calculateFromTransactions(userId, dto.year, dto.month);
    }
};
exports.BalanceSnapshotsController = BalanceSnapshotsController;
__decorate([
    (0, common_1.Get)('monthly'),
    (0, swagger_1.ApiOperation)({ summary: 'Get monthly balance matrix for all accounts' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Monthly matrix retrieved' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)('year')),
    __param(2, (0, common_1.Query)('month')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Number, Number]),
    __metadata("design:returntype", void 0)
], BalanceSnapshotsController.prototype, "getMonthlyMatrix", null);
__decorate([
    (0, common_1.Put)(),
    (0, swagger_1.ApiOperation)({ summary: 'Upsert a single balance snapshot' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Snapshot upserted with diff info' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, balance_snapshot_dto_1.UpsertBalanceSnapshotDto]),
    __metadata("design:returntype", void 0)
], BalanceSnapshotsController.prototype, "upsertSnapshot", null);
__decorate([
    (0, common_1.Post)('bulk-upsert'),
    (0, swagger_1.ApiOperation)({ summary: 'Bulk upsert multiple balance snapshots' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Snapshots upserted' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, balance_snapshot_dto_1.BulkUpsertSnapshotDto]),
    __metadata("design:returntype", void 0)
], BalanceSnapshotsController.prototype, "bulkUpsert", null);
__decorate([
    (0, common_1.Post)('calculate'),
    (0, swagger_1.ApiOperation)({ summary: 'Auto-calculate snapshots from transaction history' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Snapshots calculated from transactions' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, balance_snapshot_dto_1.CalculateSnapshotsDto]),
    __metadata("design:returntype", void 0)
], BalanceSnapshotsController.prototype, "calculateFromTransactions", null);
exports.BalanceSnapshotsController = BalanceSnapshotsController = __decorate([
    (0, swagger_1.ApiTags)('Balance Snapshots'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('balance-snapshots'),
    __metadata("design:paramtypes", [balance_snapshots_service_1.BalanceSnapshotsService])
], BalanceSnapshotsController);
//# sourceMappingURL=balance-snapshots.controller.js.map