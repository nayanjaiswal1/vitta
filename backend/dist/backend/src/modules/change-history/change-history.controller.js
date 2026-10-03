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
exports.ChangeHistoryController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const block_demo_decorator_1 = require("../../common/decorators/block-demo.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const change_history_service_1 = require("./change-history.service");
let ChangeHistoryController = class ChangeHistoryController {
    constructor(changeHistoryService) {
        this.changeHistoryService = changeHistoryService;
    }
    list(userId, source, offset) {
        return this.changeHistoryService.list(userId, source, Math.max(Number(offset) || 0, 0));
    }
    revert(userId, id) {
        return this.changeHistoryService.revert(userId, id);
    }
};
exports.ChangeHistoryController = ChangeHistoryController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Recent batch changes (newest first), optionally for one source' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)('source')),
    __param(2, (0, common_1.Query)('offset')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], ChangeHistoryController.prototype, "list", null);
__decorate([
    (0, common_1.Post)(':id/revert'),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({ summary: 'Go back to the state before this change (also undoes newer ones)' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], ChangeHistoryController.prototype, "revert", null);
exports.ChangeHistoryController = ChangeHistoryController = __decorate([
    (0, swagger_1.ApiTags)('Change History'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('change-history'),
    __metadata("design:paramtypes", [change_history_service_1.ChangeHistoryService])
], ChangeHistoryController);
