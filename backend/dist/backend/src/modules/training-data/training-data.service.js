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
var TrainingDataService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TrainingDataService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const bank_statement_training_data_entity_1 = require("../../database/entities/bank-statement-training-data.entity");
let TrainingDataService = TrainingDataService_1 = class TrainingDataService {
    constructor(trainingDataRepository) {
        this.trainingDataRepository = trainingDataRepository;
        this.logger = new common_1.Logger(TrainingDataService_1.name);
    }
    async exportTrainingData(filters) {
        const query = this.trainingDataRepository.createQueryBuilder('td');
        if (filters?.qualityLevel) {
            query.andWhere('td.qualityLevel = :quality', { quality: filters.qualityLevel });
        }
        if (filters?.minConfidence !== undefined) {
            query.andWhere('td.overallConfidence >= :confidence', {
                confidence: filters.minConfidence,
            });
        }
        if (filters?.dateFrom) {
            query.andWhere('td.createdAt >= :dateFrom', { dateFrom: filters.dateFrom });
        }
        if (filters?.dateTo) {
            query.andWhere('td.createdAt <= :dateTo', { dateTo: filters.dateTo });
        }
        if (filters?.bankName) {
            query.andWhere('td.bankName ILIKE :bankName', {
                bankName: `%${filters.bankName}%`,
            });
        }
        if (filters?.extractionMethod) {
            query.andWhere('td.extractionMethod = :method', {
                method: filters.extractionMethod,
            });
        }
        if (filters?.isValidForTraining !== undefined) {
            query.andWhere('td.isValidForTraining = :isValid', {
                isValid: filters.isValidForTraining,
            });
        }
        if (filters?.wasEdited !== undefined) {
            query.andWhere('td.wasEdited = :wasEdited', {
                wasEdited: filters.wasEdited,
            });
        }
        query.andWhere('td.userConsentedToTraining = true');
        query.orderBy('td.trainingWeight', 'DESC');
        query.addOrderBy('td.overallConfidence', 'DESC');
        const data = await query.getMany();
        this.logger.log(`Exporting ${data.length} training data records`);
        return data.map((item) => ({
            input: {
                rawText: item.rawPdfText,
                tables: item.extractedTables,
                metadata: item.extendedMetadata,
            },
            output: item.aiExtractedData,
            groundTruth: item.wasEdited ? item.userCorrectedData : undefined,
            metadata: {
                id: item.id,
                bankName: item.bankName,
                statementFormat: item.statementFormat,
                extractionMethod: item.extractionMethod,
                confidence: item.overallConfidence,
                transactionCount: item.transactionCount,
                wasEdited: item.wasEdited,
                createdAt: item.createdAt,
            },
        }));
    }
    async getStatistics() {
        const query = this.trainingDataRepository.createQueryBuilder('td');
        const totalRecords = await query.getCount();
        const byQuality = await query
            .select('td.qualityLevel', 'quality')
            .addSelect('COUNT(*)', 'count')
            .groupBy('td.qualityLevel')
            .getRawMany();
        const byMethod = await query
            .select('td.extractionMethod', 'method')
            .addSelect('COUNT(*)', 'count')
            .groupBy('td.extractionMethod')
            .getRawMany();
        const byBank = await query
            .select('td.bankName', 'bank')
            .addSelect('COUNT(*)', 'count')
            .where('td.bankName IS NOT NULL')
            .groupBy('td.bankName')
            .orderBy('count', 'DESC')
            .limit(10)
            .getRawMany();
        const avgConfidenceResult = await query.select('AVG(td.overallConfidence)', 'avg').getRawOne();
        const editedRecords = await query.where('td.wasEdited = true').getCount();
        const validForTraining = await query.where('td.isValidForTraining = true').getCount();
        return {
            totalRecords,
            byQuality: Object.fromEntries(byQuality.map((item) => [item.quality || 'unknown', parseInt(item.count)])),
            byMethod: Object.fromEntries(byMethod.map((item) => [item.method || 'unknown', parseInt(item.count)])),
            byBank: Object.fromEntries(byBank.map((item) => [item.bank, parseInt(item.count)])),
            averageConfidence: parseFloat(avgConfidenceResult.avg) || 0,
            editedRecords,
            validForTraining,
        };
    }
    async updateTrainingValidity(ids, isValid) {
        await this.trainingDataRepository
            .createQueryBuilder()
            .update()
            .set({ isValidForTraining: isValid })
            .whereInIds(ids)
            .execute();
        this.logger.log(`Updated ${ids.length} records, isValidForTraining=${isValid}`);
    }
    async deleteLowQualityData(minConfidence = 50) {
        const result = await this.trainingDataRepository
            .createQueryBuilder()
            .delete()
            .where('overallConfidence < :minConfidence', { minConfidence })
            .andWhere('wasEdited = false')
            .execute();
        this.logger.log(`Deleted ${result.affected} low quality records (confidence < ${minConfidence})`);
        return result.affected || 0;
    }
};
exports.TrainingDataService = TrainingDataService;
exports.TrainingDataService = TrainingDataService = TrainingDataService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(bank_statement_training_data_entity_1.BankStatementTrainingData)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], TrainingDataService);
//# sourceMappingURL=training-data.service.js.map