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
exports.ImportController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const import_service_1 = require("./import.service");
const import_dto_1 = require("./dto/import.dto");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const block_demo_decorator_1 = require("../../common/decorators/block-demo.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const entities_1 = require("../../database/entities");
const ImportType = entities_1.ImportSourceKind;
let ImportController = class ImportController {
    constructor(importService) {
        this.importService = importService;
    }
    createImportLog(userId, createDto) {
        return this.importService.createImportLog(userId, createDto);
    }
    parseFile(user, parseDto) {
        return this.importService.parseFile(user, parseDto);
    }
    confirmImport(userId, confirmDto) {
        return this.importService.confirmImport(userId, confirmDto);
    }
    getImportHistory(userId, query) {
        return this.importService.getImportHistory(userId, query.status, query.type);
    }
    getImportDetails(userId, importId) {
        return this.importService.getImportDetails(userId, importId);
    }
    deleteImport(userId, importId) {
        return this.importService.deleteImport(userId, importId);
    }
};
exports.ImportController = ImportController;
__decorate([
    (0, common_1.Post)('create'),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiOperation)({ summary: 'Create import log entry' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Import log created' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, import_dto_1.CreateImportDto]),
    __metadata("design:returntype", void 0)
], ImportController.prototype, "createImportLog", null);
__decorate([
    (0, common_1.Post)('parse'),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiOperation)({ summary: 'Parse file and extract transactions' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'File parsed successfully, returns transaction preview',
    }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'File parsing failed' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [entities_1.User, import_dto_1.ParseFileDto]),
    __metadata("design:returntype", void 0)
], ImportController.prototype, "parseFile", null);
__decorate([
    (0, common_1.Post)('confirm'),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiOperation)({ summary: 'Confirm and execute import' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Import completed successfully' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Import failed' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, import_dto_1.ConfirmImportDto]),
    __metadata("design:returntype", void 0)
], ImportController.prototype, "confirmImport", null);
__decorate([
    (0, common_1.Get)('history'),
    (0, swagger_1.ApiOperation)({ summary: 'Get import history' }),
    (0, swagger_1.ApiQuery)({ name: 'status', enum: entities_1.ImportStatus, required: false }),
    (0, swagger_1.ApiQuery)({ name: 'type', enum: ImportType, required: false }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, import_dto_1.GetImportHistoryDto]),
    __metadata("design:returntype", void 0)
], ImportController.prototype, "getImportHistory", null);
__decorate([
    (0, common_1.Get)(':importId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get import details with transactions' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns import log and associated transactions' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('importId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], ImportController.prototype, "getImportDetails", null);
__decorate([
    (0, common_1.Delete)(':importId'),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiOperation)({ summary: 'Delete import and associated transactions' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Import deleted successfully' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('importId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], ImportController.prototype, "deleteImport", null);
exports.ImportController = ImportController = __decorate([
    (0, swagger_1.ApiTags)('Import'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('import'),
    __metadata("design:paramtypes", [import_service_1.ImportService])
], ImportController);
//# sourceMappingURL=import.controller.js.map