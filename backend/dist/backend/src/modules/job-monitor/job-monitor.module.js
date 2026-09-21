"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JobMonitorModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const bull_1 = require("@nestjs/bull");
const schedule_1 = require("@nestjs/schedule");
const job_monitor_controller_1 = require("./job-monitor.controller");
const job_monitor_service_1 = require("./job-monitor.service");
const job_scheduler_service_1 = require("./schedulers/job-scheduler.service");
const entities_1 = require("../../database/entities");
let JobMonitorModule = class JobMonitorModule {
};
exports.JobMonitorModule = JobMonitorModule;
exports.JobMonitorModule = JobMonitorModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([entities_1.Job, entities_1.JobLog, entities_1.User, entities_1.EmailConnection]),
            bull_1.BullModule.registerQueue({ name: 'reports' }, { name: 'insights' }, { name: 'email' }, { name: 'transaction-jobs' }, { name: 'statement-processing' }, { name: 'category-recalibration' }),
            schedule_1.ScheduleModule.forRoot(),
        ],
        controllers: [job_monitor_controller_1.JobMonitorController],
        providers: [job_monitor_service_1.JobMonitorService, job_scheduler_service_1.JobSchedulerService],
        exports: [job_monitor_service_1.JobMonitorService],
    })
], JobMonitorModule);
//# sourceMappingURL=job-monitor.module.js.map