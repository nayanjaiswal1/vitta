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
exports.CategoriesController = void 0;
const common_1 = require("@nestjs/common");
const bull_1 = require("@nestjs/bull");
const swagger_1 = require("@nestjs/swagger");
const categories_service_1 = require("./categories.service");
const category_dto_1 = require("./dto/category.dto");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const entities_1 = require("../../database/entities");
const ai_service_1 = require("../ai/ai.service");
const job_monitor_service_1 = require("../job-monitor/job-monitor.service");
let CategoriesController = class CategoriesController {
    constructor(categoriesService, aiService, jobMonitorService, recalibrationQueue) {
        this.categoriesService = categoriesService;
        this.aiService = aiService;
        this.jobMonitorService = jobMonitorService;
        this.recalibrationQueue = recalibrationQueue;
    }
    create(userId, createDto) {
        return this.categoriesService.create(userId, createDto);
    }
    findAll(userId, includeDefault, search, type, limit, offset) {
        return this.categoriesService.findAll(userId, { includeDefault, search, type, limit, offset });
    }
    findTree(userId) {
        return this.categoriesService.findTree(userId);
    }
    findByType(userId, type) {
        return this.categoriesService.findByType(userId, type);
    }
    findOne(id, userId) {
        return this.categoriesService.findOne(id, userId);
    }
    async getUsage(id, userId) {
        await this.categoriesService.findOne(id, userId);
        return this.categoriesService.getCategoryUsage(id);
    }
    getDescendants(id, userId) {
        return this.categoriesService.getDescendants(id, userId);
    }
    getAncestors(id, userId) {
        return this.categoriesService.getAncestors(id, userId);
    }
    update(id, userId, updateDto) {
        return this.categoriesService.update(id, userId, updateDto);
    }
    remove(id, userId) {
        return this.categoriesService.remove(id, userId);
    }
    merge(userId, mergeDto) {
        return this.categoriesService.merge(mergeDto.primaryId, mergeDto.secondaryIds, userId);
    }
    analyzeRecalibration(userId) {
        return this.aiService.analyzeCategories(userId);
    }
    async applyRecalibration(userId, body) {
        if (!body?.actions?.length) {
            throw new common_1.BadRequestException('No actions provided');
        }
        const monitorJob = await this.jobMonitorService.createJob(entities_1.JobKind.CATEGORY_RECALIBRATION, userId, { actionCount: body.actions.length });
        const job = await this.recalibrationQueue.add('apply-recalibration', { userId, actions: body.actions }, { jobId: monitorJob.id });
        return {
            success: true,
            message: 'Recalibration queued',
            jobId: job.id,
            status: 'queued',
        };
    }
    async getRecalibrationJobStatus(userId, jobId) {
        const job = await this.recalibrationQueue.getJob(jobId);
        if (!job) {
            throw new common_1.NotFoundException('Job not found');
        }
        if (job.data?.userId !== userId) {
            throw new common_1.NotFoundException('Job not found');
        }
        const state = await job.getState();
        const progress = job.progress();
        const result = job.returnvalue;
        const failedReason = job.failedReason;
        return { id: job.id, status: state, progress, result, failedReason };
    }
    archive(id, userId) {
        return this.categoriesService.archive(id, userId);
    }
    unarchive(id, userId) {
        return this.categoriesService.unarchive(id, userId);
    }
    getUsageStats(userId) {
        return this.categoriesService.getUsageStats(userId);
    }
    getArchived(userId) {
        return this.categoriesService.getArchived(userId);
    }
    hideCategory(id, userId) {
        return this.categoriesService.hideCategory(id, userId);
    }
    showCategory(id, userId) {
        return this.categoriesService.showCategory(id, userId);
    }
    getHiddenCategories(userId) {
        return this.categoriesService.getHiddenCategories(userId);
    }
};
exports.CategoriesController = CategoriesController;
__decorate([
    (0, common_1.Post)(),
    (0, swagger_1.ApiOperation)({ summary: 'Create a new category' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Category created successfully' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, category_dto_1.CreateCategoryDto]),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get all categories' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Categories retrieved successfully' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)('includeDefault')),
    __param(2, (0, common_1.Query)('search')),
    __param(3, (0, common_1.Query)('type')),
    __param(4, (0, common_1.Query)('limit')),
    __param(5, (0, common_1.Query)('offset')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Boolean, String, String, Number, Number]),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('tree'),
    (0, swagger_1.ApiOperation)({ summary: 'Get categories as a tree structure' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "findTree", null);
__decorate([
    (0, common_1.Get)('type/:type'),
    (0, swagger_1.ApiOperation)({ summary: 'Get categories by type' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('type')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "findByType", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Get a category by ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "findOne", null);
__decorate([
    (0, common_1.Get)(':id/usage'),
    (0, swagger_1.ApiOperation)({
        summary: "What's currently attached to a category (blocks deletion if non-zero)",
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], CategoriesController.prototype, "getUsage", null);
__decorate([
    (0, common_1.Get)(':id/descendants'),
    (0, swagger_1.ApiOperation)({ summary: 'Get all descendant categories' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "getDescendants", null);
__decorate([
    (0, common_1.Get)(':id/ancestors'),
    (0, swagger_1.ApiOperation)({ summary: 'Get all ancestor categories' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "getAncestors", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Update a category' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, category_dto_1.UpdateCategoryDto]),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Delete a category' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "remove", null);
__decorate([
    (0, common_1.Post)('merge'),
    (0, swagger_1.ApiOperation)({ summary: 'Merge multiple categories into one' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Categories merged successfully' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "merge", null);
__decorate([
    (0, common_1.Post)('recalibrate/analyze'),
    (0, swagger_1.ApiOperation)({
        summary: "AI pass over the user's categories: suggest merges, tree fixes, and icon fixes",
    }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Suggestions generated' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "analyzeRecalibration", null);
__decorate([
    (0, common_1.Post)('recalibrate/apply'),
    (0, swagger_1.ApiOperation)({ summary: 'Apply approved recalibration suggestions (runs as a background job)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Job queued' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], CategoriesController.prototype, "applyRecalibration", null);
__decorate([
    (0, common_1.Get)('recalibrate/job/:jobId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get recalibration job status/result' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Job status retrieved' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('jobId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], CategoriesController.prototype, "getRecalibrationJobStatus", null);
__decorate([
    (0, common_1.Post)(':id/archive'),
    (0, swagger_1.ApiOperation)({ summary: 'Archive a category' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "archive", null);
__decorate([
    (0, common_1.Post)(':id/unarchive'),
    (0, swagger_1.ApiOperation)({ summary: 'Unarchive a category' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "unarchive", null);
__decorate([
    (0, common_1.Get)('stats/usage'),
    (0, swagger_1.ApiOperation)({ summary: 'Get category usage statistics' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "getUsageStats", null);
__decorate([
    (0, common_1.Get)('archived/list'),
    (0, swagger_1.ApiOperation)({ summary: 'Get all archived categories' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "getArchived", null);
__decorate([
    (0, common_1.Post)(':id/hide'),
    (0, swagger_1.ApiOperation)({ summary: 'Hide a default category from view' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "hideCategory", null);
__decorate([
    (0, common_1.Post)(':id/show'),
    (0, swagger_1.ApiOperation)({ summary: 'Show a hidden category' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "showCategory", null);
__decorate([
    (0, common_1.Get)('hidden/list'),
    (0, swagger_1.ApiOperation)({ summary: 'Get all hidden categories' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "getHiddenCategories", null);
exports.CategoriesController = CategoriesController = __decorate([
    (0, swagger_1.ApiTags)('Categories'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('categories'),
    __param(3, (0, bull_1.InjectQueue)('category-recalibration')),
    __metadata("design:paramtypes", [categories_service_1.CategoriesService,
        ai_service_1.AiService,
        job_monitor_service_1.JobMonitorService, Object])
], CategoriesController);
//# sourceMappingURL=categories.controller.js.map