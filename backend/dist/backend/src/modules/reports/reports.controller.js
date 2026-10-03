'use strict';
var __createBinding =
  (this && this.__createBinding) ||
  (Object.create
    ? function (o, m, k, k2) {
        if (k2 === undefined) k2 = k;
        var desc = Object.getOwnPropertyDescriptor(m, k);
        if (!desc || ('get' in desc ? !m.__esModule : desc.writable || desc.configurable)) {
          desc = {
            enumerable: true,
            get: function () {
              return m[k];
            },
          };
        }
        Object.defineProperty(o, k2, desc);
      }
    : function (o, m, k, k2) {
        if (k2 === undefined) k2 = k;
        o[k2] = m[k];
      });
var __setModuleDefault =
  (this && this.__setModuleDefault) ||
  (Object.create
    ? function (o, v) {
        Object.defineProperty(o, 'default', { enumerable: true, value: v });
      }
    : function (o, v) {
        o['default'] = v;
      });
var __decorate =
  (this && this.__decorate) ||
  function (decorators, target, key, desc) {
    var c = arguments.length,
      r =
        c < 3
          ? target
          : desc === null
            ? (desc = Object.getOwnPropertyDescriptor(target, key))
            : desc,
      d;
    if (typeof Reflect === 'object' && typeof Reflect.decorate === 'function')
      r = Reflect.decorate(decorators, target, key, desc);
    else
      for (var i = decorators.length - 1; i >= 0; i--)
        if ((d = decorators[i]))
          r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return (c > 3 && r && Object.defineProperty(target, key, r), r);
  };
var __importStar =
  (this && this.__importStar) ||
  (function () {
    var ownKeys = function (o) {
      ownKeys =
        Object.getOwnPropertyNames ||
        function (o) {
          var ar = [];
          for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
          return ar;
        };
      return ownKeys(o);
    };
    return function (mod) {
      if (mod && mod.__esModule) return mod;
      var result = {};
      if (mod != null)
        for (var k = ownKeys(mod), i = 0; i < k.length; i++)
          if (k[i] !== 'default') __createBinding(result, mod, k[i]);
      __setModuleDefault(result, mod);
      return result;
    };
  })();
var __metadata =
  (this && this.__metadata) ||
  function (k, v) {
    if (typeof Reflect === 'object' && typeof Reflect.metadata === 'function')
      return Reflect.metadata(k, v);
  };
var __param =
  (this && this.__param) ||
  function (paramIndex, decorator) {
    return function (target, key) {
      decorator(target, key, paramIndex);
    };
  };
Object.defineProperty(exports, '__esModule', { value: true });
exports.ReportsController = void 0;
const common_1 = require('@nestjs/common');
const jwt_auth_guard_1 = require('../../common/guards/jwt-auth.guard');
const throttler_1 = require('@nestjs/throttler');
const reports_service_1 = require('./reports.service');
const create_report_dto_1 = require('./dto/create-report.dto');
const update_report_dto_1 = require('./dto/update-report.dto');
const generate_report_dto_1 = require('./dto/generate-report.dto');
const query_reports_dto_1 = require('./dto/query-reports.dto');
const fs = __importStar(require('fs'));
const path = __importStar(require('path'));
let ReportsController = class ReportsController {
  constructor(reportsService) {
    this.reportsService = reportsService;
  }
  async create(createReportDto, req) {
    return this.reportsService.create(createReportDto, req.user.userId);
  }
  async findAll(query, req) {
    return this.reportsService.findAll(query, req.user.userId);
  }
  getTemplates() {
    return this.reportsService.getTemplates();
  }
  getTemplate(type) {
    return this.reportsService.getTemplate(type);
  }
  async createFromTemplate(type, name, req) {
    return this.reportsService.createFromTemplate(type, req.user.userId, name);
  }
  async findOne(id, req) {
    return this.reportsService.findOne(id, req.user.userId);
  }
  async update(id, updateReportDto, req) {
    return this.reportsService.update(id, updateReportDto, req.user.userId);
  }
  async remove(id, req) {
    await this.reportsService.remove(id, req.user.userId);
  }
  async duplicate(id, req) {
    return this.reportsService.duplicate(id, req.user.userId);
  }
  async generateReport(id, generateReportDto, req) {
    return this.reportsService.generateReport(id, generateReportDto, req.user.userId);
  }
  async previewReport(id, month, period, req) {
    if (month && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      throw new common_1.BadRequestException('month must be YYYY-MM');
    }
    if (period && period !== 'month' && period !== 'year') {
      throw new common_1.BadRequestException('period must be month or year');
    }
    return this.reportsService.previewReport(id, req.user.userId, month, period);
  }
  async getGeneratedReports(id, req) {
    return this.reportsService.getGeneratedReports(id, req.user.userId);
  }
  async getGeneratedReport(id, req) {
    return this.reportsService.getGeneratedReport(id, req.user.userId);
  }
  async downloadGeneratedReport(id, req, res) {
    const generatedReport = await this.reportsService.getGeneratedReport(id, req.user.userId);
    if (!generatedReport.filePath || !fs.existsSync(generatedReport.filePath)) {
      throw new Error('Report file not found');
    }
    const file = fs.createReadStream(generatedReport.filePath);
    const stat = fs.statSync(generatedReport.filePath);
    res.set({
      'Content-Type': this.getContentType(generatedReport.format),
      'Content-Disposition': `attachment; filename="${path.basename(generatedReport.filePath || 'report')}"`,
      'Content-Length': stat.size,
    });
    return new common_1.StreamableFile(file);
  }
  async deleteGeneratedReport(id, req) {
    await this.reportsService.deleteGeneratedReport(id, req.user.userId);
  }
  getContentType(format) {
    switch (format) {
      case 'pdf':
        return 'application/pdf';
      case 'excel':
        return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      case 'csv':
        return 'text/csv';
      case 'json':
        return 'application/json';
      default:
        return 'application/octet-stream';
    }
  }
};
exports.ReportsController = ReportsController;
__decorate(
  [
    (0, common_1.Post)(),
    (0, throttler_1.Throttle)({ default: { limit: 10, ttl: 60000 } }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [create_report_dto_1.CreateReportDto, Object]),
    __metadata('design:returntype', Promise),
  ],
  ReportsController.prototype,
  'create',
  null,
);
__decorate(
  [
    (0, common_1.Get)(),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Request)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [query_reports_dto_1.QueryReportsDto, Object]),
    __metadata('design:returntype', Promise),
  ],
  ReportsController.prototype,
  'findAll',
  null,
);
__decorate(
  [
    (0, common_1.Get)('templates'),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', []),
    __metadata('design:returntype', void 0),
  ],
  ReportsController.prototype,
  'getTemplates',
  null,
);
__decorate(
  [
    (0, common_1.Get)('templates/:type'),
    __param(0, (0, common_1.Param)('type')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String]),
    __metadata('design:returntype', void 0),
  ],
  ReportsController.prototype,
  'getTemplate',
  null,
);
__decorate(
  [
    (0, common_1.Post)('templates/:type'),
    (0, throttler_1.Throttle)({ default: { limit: 10, ttl: 60000 } }),
    __param(0, (0, common_1.Param)('type')),
    __param(1, (0, common_1.Body)('name')),
    __param(2, (0, common_1.Request)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String, Object]),
    __metadata('design:returntype', Promise),
  ],
  ReportsController.prototype,
  'createFromTemplate',
  null,
);
__decorate(
  [
    (0, common_1.Get)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, Object]),
    __metadata('design:returntype', Promise),
  ],
  ReportsController.prototype,
  'findOne',
  null,
);
__decorate(
  [
    (0, common_1.Put)(':id'),
    (0, throttler_1.Throttle)({ default: { limit: 20, ttl: 60000 } }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, update_report_dto_1.UpdateReportDto, Object]),
    __metadata('design:returntype', Promise),
  ],
  ReportsController.prototype,
  'update',
  null,
);
__decorate(
  [
    (0, common_1.Delete)(':id'),
    (0, common_1.HttpCode)(common_1.HttpStatus.NO_CONTENT),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, Object]),
    __metadata('design:returntype', Promise),
  ],
  ReportsController.prototype,
  'remove',
  null,
);
__decorate(
  [
    (0, common_1.Post)(':id/duplicate'),
    (0, throttler_1.Throttle)({ default: { limit: 5, ttl: 60000 } }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, Object]),
    __metadata('design:returntype', Promise),
  ],
  ReportsController.prototype,
  'duplicate',
  null,
);
__decorate(
  [
    (0, common_1.Post)(':id/generate'),
    (0, throttler_1.Throttle)({ default: { limit: 5, ttl: 60000 } }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, generate_report_dto_1.GenerateReportDto, Object]),
    __metadata('design:returntype', Promise),
  ],
  ReportsController.prototype,
  'generateReport',
  null,
);
__decorate(
  [
    (0, common_1.Get)(':id/preview'),
    (0, throttler_1.Throttle)({ default: { limit: 10, ttl: 60000 } }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Query)('month')),
    __param(2, (0, common_1.Query)('period')),
    __param(3, (0, common_1.Request)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String, String, Object]),
    __metadata('design:returntype', Promise),
  ],
  ReportsController.prototype,
  'previewReport',
  null,
);
__decorate(
  [
    (0, common_1.Get)(':id/generated'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, Object]),
    __metadata('design:returntype', Promise),
  ],
  ReportsController.prototype,
  'getGeneratedReports',
  null,
);
__decorate(
  [
    (0, common_1.Get)('generated/:id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, Object]),
    __metadata('design:returntype', Promise),
  ],
  ReportsController.prototype,
  'getGeneratedReport',
  null,
);
__decorate(
  [
    (0, common_1.Get)('generated/:id/download'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __param(2, (0, common_1.Res)({ passthrough: true })),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, Object, Object]),
    __metadata('design:returntype', Promise),
  ],
  ReportsController.prototype,
  'downloadGeneratedReport',
  null,
);
__decorate(
  [
    (0, common_1.Delete)('generated/:id'),
    (0, common_1.HttpCode)(common_1.HttpStatus.NO_CONTENT),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, Object]),
    __metadata('design:returntype', Promise),
  ],
  ReportsController.prototype,
  'deleteGeneratedReport',
  null,
);
exports.ReportsController = ReportsController = __decorate(
  [
    (0, common_1.Controller)('reports'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __metadata('design:paramtypes', [reports_service_1.ReportsService]),
  ],
  ReportsController,
);
