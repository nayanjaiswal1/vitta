"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GdprModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const gdpr_controller_1 = require("./gdpr.controller");
const gdpr_service_1 = require("./gdpr.service");
const entities_1 = require("../../database/entities");
let GdprModule = class GdprModule {
};
exports.GdprModule = GdprModule;
exports.GdprModule = GdprModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                entities_1.User,
                entities_1.Account,
                entities_1.Transaction,
                entities_1.Category,
                entities_1.Tag,
                entities_1.Budget,
                entities_1.LedgerGroupMember,
                entities_1.LedgerGroup,
                entities_1.LedgerEntry,
                entities_1.InvestmentLot,
                entities_1.Notification,
                entities_1.Reminder,
                entities_1.EmailConnection,
                entities_1.ImportLog,
                entities_1.Session,
                entities_1.AuditLog,
                entities_1.DeletedUser,
            ]),
        ],
        controllers: [gdpr_controller_1.GdprController],
        providers: [gdpr_service_1.GdprService],
        exports: [gdpr_service_1.GdprService],
    })
], GdprModule);
//# sourceMappingURL=gdpr.module.js.map