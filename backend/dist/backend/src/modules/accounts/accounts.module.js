"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccountsModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const accounts_service_1 = require("./accounts.service");
const accounts_controller_1 = require("./accounts.controller");
const account_matching_service_1 = require("./account-matching.service");
const entities_1 = require("../../database/entities");
const audit_module_1 = require("../audit/audit.module");
let AccountsModule = class AccountsModule {
};
exports.AccountsModule = AccountsModule;
exports.AccountsModule = AccountsModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([entities_1.Account, entities_1.Transaction]), audit_module_1.AuditModule],
        controllers: [accounts_controller_1.AccountsController],
        providers: [accounts_service_1.AccountsService, account_matching_service_1.AccountMatchingService],
        exports: [accounts_service_1.AccountsService, account_matching_service_1.AccountMatchingService],
    })
], AccountsModule);
//# sourceMappingURL=accounts.module.js.map