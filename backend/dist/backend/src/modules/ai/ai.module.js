"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const ai_service_1 = require("./ai.service");
const ai_categorization_feedback_service_1 = require("./ai-categorization-feedback.service");
const ollama_service_1 = require("./ollama.service");
const ai_provider_service_1 = require("./ai-provider.service");
const gemini_service_1 = require("./gemini.service");
const ocr_space_service_1 = require("./ocr-space.service");
const ai_controller_1 = require("./ai.controller");
const entities_1 = require("../../database/entities");
let AiModule = class AiModule {
};
exports.AiModule = AiModule;
exports.AiModule = AiModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                entities_1.Transaction,
                entities_1.Category,
                entities_1.Budget,
                entities_1.Tag,
                entities_1.AiCategorizationFeedback,
                entities_1.AiConfig,
            ]),
        ],
        controllers: [ai_controller_1.AiController],
        providers: [
            ai_service_1.AiService,
            ai_categorization_feedback_service_1.AiCategorizationFeedbackService,
            ollama_service_1.OllamaService,
            ai_provider_service_1.AiProviderService,
            gemini_service_1.GeminiService,
            ocr_space_service_1.OcrSpaceService,
        ],
        exports: [
            ai_service_1.AiService,
            ai_categorization_feedback_service_1.AiCategorizationFeedbackService,
            ai_provider_service_1.AiProviderService,
            gemini_service_1.GeminiService,
            ocr_space_service_1.OcrSpaceService,
        ],
    })
], AiModule);
//# sourceMappingURL=ai.module.js.map