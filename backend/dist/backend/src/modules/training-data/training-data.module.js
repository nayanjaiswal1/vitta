"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TrainingDataModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const training_data_service_1 = require("./training-data.service");
const training_data_controller_1 = require("./training-data.controller");
const bank_statement_training_data_entity_1 = require("../../database/entities/bank-statement-training-data.entity");
let TrainingDataModule = class TrainingDataModule {
};
exports.TrainingDataModule = TrainingDataModule;
exports.TrainingDataModule = TrainingDataModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([bank_statement_training_data_entity_1.BankStatementTrainingData])],
        controllers: [training_data_controller_1.TrainingDataController],
        providers: [training_data_service_1.TrainingDataService],
        exports: [training_data_service_1.TrainingDataService],
    })
], TrainingDataModule);
//# sourceMappingURL=training-data.module.js.map