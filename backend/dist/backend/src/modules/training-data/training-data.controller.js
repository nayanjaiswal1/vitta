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
exports.TrainingDataController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const training_data_service_1 = require("./training-data.service");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const entities_1 = require("../../database/entities");
let TrainingDataController = class TrainingDataController {
    constructor(trainingDataService) {
        this.trainingDataService = trainingDataService;
    }
    async exportTrainingData(qualityLevel, minConfidence, dateFrom, dateTo, bankName, extractionMethod, isValidForTraining, wasEdited) {
        const filters = {
            qualityLevel,
            minConfidence: minConfidence ? Number(minConfidence) : undefined,
            dateFrom: dateFrom ? new Date(dateFrom) : undefined,
            dateTo: dateTo ? new Date(dateTo) : undefined,
            bankName,
            extractionMethod,
            isValidForTraining: isValidForTraining !== undefined ? Boolean(isValidForTraining) : undefined,
            wasEdited: wasEdited !== undefined ? Boolean(wasEdited) : undefined,
        };
        return await this.trainingDataService.exportTrainingData(filters);
    }
    async getStatistics() {
        return await this.trainingDataService.getStatistics();
    }
    async updateTrainingValidity(body) {
        await this.trainingDataService.updateTrainingValidity(body.ids, body.isValid);
        return {
            success: true,
            message: `Updated ${body.ids.length} records, isValidForTraining=${body.isValid}`,
        };
    }
    async deleteLowQualityData(minConfidence) {
        const deletedCount = await this.trainingDataService.deleteLowQualityData(minConfidence ? Number(minConfidence) : 50);
        return {
            success: true,
            deletedCount,
            message: `Deleted ${deletedCount} low quality records`,
        };
    }
};
exports.TrainingDataController = TrainingDataController;
__decorate([
    (0, common_1.Get)('export'),
    (0, roles_decorator_1.Roles)(entities_1.UserRole.ADMIN),
    (0, swagger_1.ApiOperation)({
        summary: 'Export training data (Admin only)',
        description: `
      Export bank statement training data in JSONL format for ML model training.
      Includes raw PDF text, AI extractions, and user corrections.
      Only exports data with user consent.
    `,
    }),
    (0, swagger_1.ApiQuery)({ name: 'qualityLevel', required: false, enum: ['low', 'medium', 'high', 'gold'] }),
    (0, swagger_1.ApiQuery)({ name: 'minConfidence', required: false, type: Number, example: 80 }),
    (0, swagger_1.ApiQuery)({ name: 'dateFrom', required: false, type: String, example: '2024-01-01' }),
    (0, swagger_1.ApiQuery)({ name: 'dateTo', required: false, type: String, example: '2024-12-31' }),
    (0, swagger_1.ApiQuery)({ name: 'bankName', required: false, type: String, example: 'HDFC' }),
    (0, swagger_1.ApiQuery)({ name: 'extractionMethod', required: false, enum: ['regex', 'ai', 'gemini', 'ocr'] }),
    (0, swagger_1.ApiQuery)({ name: 'isValidForTraining', required: false, type: Boolean }),
    (0, swagger_1.ApiQuery)({
        name: 'wasEdited',
        required: false,
        type: Boolean,
        description: 'Only user-corrected data',
    }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Training data exported successfully',
        schema: {
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    input: {
                        type: 'object',
                        properties: {
                            rawText: { type: 'string' },
                            tables: { type: 'object' },
                            metadata: { type: 'object' },
                        },
                    },
                    output: { type: 'object', description: 'AI extracted transactions' },
                    groundTruth: { type: 'object', description: 'User-corrected data (if available)' },
                    metadata: {
                        type: 'object',
                        properties: {
                            id: { type: 'string' },
                            bankName: { type: 'string' },
                            confidence: { type: 'number' },
                            wasEdited: { type: 'boolean' },
                        },
                    },
                },
            },
        },
    }),
    __param(0, (0, common_1.Query)('qualityLevel')),
    __param(1, (0, common_1.Query)('minConfidence')),
    __param(2, (0, common_1.Query)('dateFrom')),
    __param(3, (0, common_1.Query)('dateTo')),
    __param(4, (0, common_1.Query)('bankName')),
    __param(5, (0, common_1.Query)('extractionMethod')),
    __param(6, (0, common_1.Query)('isValidForTraining')),
    __param(7, (0, common_1.Query)('wasEdited')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Number, String, String, String, String, Boolean, Boolean]),
    __metadata("design:returntype", Promise)
], TrainingDataController.prototype, "exportTrainingData", null);
__decorate([
    (0, common_1.Get)('statistics'),
    (0, roles_decorator_1.Roles)(entities_1.UserRole.ADMIN),
    (0, swagger_1.ApiOperation)({
        summary: 'Get training data statistics (Admin only)',
        description: 'Get statistics about stored training data',
    }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Statistics retrieved successfully',
        schema: {
            type: 'object',
            properties: {
                totalRecords: { type: 'number' },
                byQuality: { type: 'object' },
                byMethod: { type: 'object' },
                byBank: { type: 'object' },
                averageConfidence: { type: 'number' },
                editedRecords: { type: 'number' },
                validForTraining: { type: 'number' },
            },
        },
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], TrainingDataController.prototype, "getStatistics", null);
__decorate([
    (0, common_1.Post)('update-validity'),
    (0, roles_decorator_1.Roles)(entities_1.UserRole.ADMIN),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({
        summary: 'Mark records as valid/invalid for training (Admin only)',
        description: 'Manually mark specific records as suitable or unsuitable for ML training',
    }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Records updated successfully',
    }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TrainingDataController.prototype, "updateTrainingValidity", null);
__decorate([
    (0, common_1.Delete)('cleanup'),
    (0, roles_decorator_1.Roles)(entities_1.UserRole.ADMIN),
    (0, swagger_1.ApiOperation)({
        summary: 'Delete low quality training data (Admin only)',
        description: 'Remove training data below a confidence threshold (keeps user-edited data)',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'minConfidence',
        required: false,
        type: Number,
        example: 50,
        description: 'Delete records below this confidence level (default: 50)',
    }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Low quality data deleted successfully',
        schema: {
            type: 'object',
            properties: {
                success: { type: 'boolean' },
                deletedCount: { type: 'number' },
                message: { type: 'string' },
            },
        },
    }),
    __param(0, (0, common_1.Query)('minConfidence')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], TrainingDataController.prototype, "deleteLowQualityData", null);
exports.TrainingDataController = TrainingDataController = __decorate([
    (0, swagger_1.ApiTags)('Training Data'),
    (0, common_1.Controller)('training-data'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [training_data_service_1.TrainingDataService])
], TrainingDataController);
//# sourceMappingURL=training-data.controller.js.map