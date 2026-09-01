"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BalanceSnapshotsModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const balance_snapshots_service_1 = require("./balance-snapshots.service");
const balance_snapshots_controller_1 = require("./balance-snapshots.controller");
const account_balance_snapshot_entity_1 = require("../../database/entities/account-balance-snapshot.entity");
const entities_1 = require("../../database/entities");
let BalanceSnapshotsModule = class BalanceSnapshotsModule {
};
exports.BalanceSnapshotsModule = BalanceSnapshotsModule;
exports.BalanceSnapshotsModule = BalanceSnapshotsModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([account_balance_snapshot_entity_1.AccountBalanceSnapshot, entities_1.Account, entities_1.Transaction])],
        controllers: [balance_snapshots_controller_1.BalanceSnapshotsController],
        providers: [balance_snapshots_service_1.BalanceSnapshotsService],
        exports: [balance_snapshots_service_1.BalanceSnapshotsService],
    })
], BalanceSnapshotsModule);
//# sourceMappingURL=balance-snapshots.module.js.map