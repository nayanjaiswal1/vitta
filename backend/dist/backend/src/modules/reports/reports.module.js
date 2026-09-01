"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportsModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const bull_1 = require("@nestjs/bull");
const reports_controller_1 = require("./reports.controller");
const reports_service_1 = require("./reports.service");
const reports_processor_1 = require("./reports.processor");
const report_generator_service_1 = require("./services/report-generator.service");
const report_export_service_1 = require("./services/report-export.service");
const report_scheduler_service_1 = require("./services/report-scheduler.service");
const entities_1 = require("../../database/entities");
const mail_module_1 = require("../mail/mail.module");
let ReportsModule = class ReportsModule {
};
exports.ReportsModule = ReportsModule;
exports.ReportsModule = ReportsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                entities_1.Report,
                entities_1.GeneratedReport,
                entities_1.Transaction,
                entities_1.Budget,
                entities_1.InvestmentLot,
                entities_1.Account,
                entities_1.LedgerEntry,
            ]),
            bull_1.BullModule.registerQueue({ name: 'reports' }),
            mail_module_1.MailModule,
        ],
        controllers: [reports_controller_1.ReportsController],
        providers: [
            reports_service_1.ReportsService,
            reports_processor_1.ReportsProcessor,
            report_generator_service_1.ReportGeneratorService,
            report_export_service_1.ReportExportService,
            report_scheduler_service_1.ReportSchedulerService,
        ],
        exports: [reports_service_1.ReportsService],
    })
], ReportsModule);
//# sourceMappingURL=reports.module.js.map