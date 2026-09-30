"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ImportModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const import_service_1 = require("./import.service");
const import_controller_1 = require("./import.controller");
const entities_1 = require("../../database/entities");
const pdf_parser_service_1 = require("./pdf-parser.service");
const password_generator_service_1 = require("./password-generator.service");
const password_handler_service_1 = require("./password-handler.service");
const bank_statement_regex_parser_service_1 = require("./bank-statement-regex-parser.service");
const bank_statement_ai_parser_service_1 = require("./bank-statement-ai-parser.service");
const bank_statement_parser_service_1 = require("./bank-statement-parser.service");
const statement_metadata_extractor_service_1 = require("./statement-metadata-extractor.service");
const statement_normalizer_service_1 = require("./statement-parsing/statement-normalizer.service");
const statement_parsing_pipeline_service_1 = require("./statement-parsing/statement-parsing-pipeline.service");
const statement_validation_service_1 = require("./statement-parsing/statement-validation.service");
const statement_deduplication_service_1 = require("./statement-parsing/statement-deduplication.service");
const statement_parser_plugin_registry_service_1 = require("./statement-parsing/statement-parser-plugin-registry.service");
const regex_statement_parser_plugin_1 = require("./statement-parsing/regex-statement-parser.plugin");
const table_statement_parser_plugin_1 = require("./statement-parsing/table-statement-parser.plugin");
const credit_card_statement_parser_service_1 = require("./credit-card-statement-parser.service");
const credit_card_statement_parser_plugin_1 = require("./statement-parsing/credit-card-statement-parser.plugin");
const onecard_statement_parser_service_1 = require("./onecard-statement-parser.service");
const onecard_statement_parser_plugin_1 = require("./statement-parsing/onecard-statement-parser.plugin");
const statement_ai_gateway_service_1 = require("./statement-parsing/statement-ai-gateway.service");
const gemini_statement_ai_provider_1 = require("./statement-parsing/gemini-statement-ai.provider");
const openai_statement_ai_provider_1 = require("./statement-parsing/openai-statement-ai.provider");
const local_statement_ai_provider_1 = require("./statement-parsing/local-statement-ai.provider");
const anthropic_statement_ai_provider_1 = require("./statement-parsing/anthropic-statement-ai.provider");
const ai_module_1 = require("../ai/ai.module");
const accounts_module_1 = require("../accounts/accounts.module");
let ImportModule = class ImportModule {
};
exports.ImportModule = ImportModule;
exports.ImportModule = ImportModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([entities_1.ImportLog, entities_1.Transaction, entities_1.Account]),
            ai_module_1.AiModule,
            accounts_module_1.AccountsModule,
        ],
        controllers: [import_controller_1.ImportController],
        providers: [
            import_service_1.ImportService,
            pdf_parser_service_1.PdfParserService,
            password_generator_service_1.PasswordGeneratorService,
            password_handler_service_1.PasswordHandlerService,
            bank_statement_regex_parser_service_1.BankStatementRegexParserService,
            bank_statement_ai_parser_service_1.BankStatementAiParserService,
            bank_statement_parser_service_1.BankStatementParserService,
            statement_metadata_extractor_service_1.StatementMetadataExtractorService,
            statement_normalizer_service_1.StatementNormalizerService,
            statement_parsing_pipeline_service_1.StatementParsingPipelineService,
            statement_validation_service_1.StatementValidationService,
            statement_deduplication_service_1.StatementDeduplicationService,
            statement_parser_plugin_registry_service_1.StatementParserPluginRegistryService,
            regex_statement_parser_plugin_1.RegexStatementParserPlugin,
            table_statement_parser_plugin_1.TableStatementParserPlugin,
            credit_card_statement_parser_service_1.CreditCardStatementParserService,
            credit_card_statement_parser_plugin_1.CreditCardStatementParserPlugin,
            onecard_statement_parser_service_1.OneCardStatementParserService,
            onecard_statement_parser_plugin_1.OneCardStatementParserPlugin,
            statement_ai_gateway_service_1.StatementAiGatewayService,
            gemini_statement_ai_provider_1.GeminiStatementAiProvider,
            openai_statement_ai_provider_1.OpenAiStatementAiProvider,
            local_statement_ai_provider_1.LocalStatementAiProvider,
            anthropic_statement_ai_provider_1.AnthropicStatementAiProvider,
        ],
        exports: [
            import_service_1.ImportService,
            bank_statement_parser_service_1.BankStatementParserService,
            pdf_parser_service_1.PdfParserService,
            password_generator_service_1.PasswordGeneratorService,
            password_handler_service_1.PasswordHandlerService,
            statement_metadata_extractor_service_1.StatementMetadataExtractorService,
            statement_normalizer_service_1.StatementNormalizerService,
            statement_parsing_pipeline_service_1.StatementParsingPipelineService,
        ],
    })
], ImportModule);
//# sourceMappingURL=import.module.js.map