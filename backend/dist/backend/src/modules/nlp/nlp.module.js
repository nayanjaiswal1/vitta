"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NlpModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const nlp_parser_service_1 = require("./nlp-parser.service");
const intent_classifier_service_1 = require("./intent-classifier.service");
const entity_linker_service_1 = require("./entity-linker.service");
const user_entity_1 = require("../../database/entities/user.entity");
const ledger_group_entity_1 = require("../../database/entities/ledger-group.entity");
const ledger_group_member_entity_1 = require("../../database/entities/ledger-group-member.entity");
const tag_entity_1 = require("../../database/entities/tag.entity");
const category_entity_1 = require("../../database/entities/category.entity");
const entities_1 = require("../../database/entities");
let NlpModule = class NlpModule {
};
exports.NlpModule = NlpModule;
exports.NlpModule = NlpModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([user_entity_1.User, ledger_group_entity_1.LedgerGroup, ledger_group_member_entity_1.LedgerGroupMember, tag_entity_1.Tag, category_entity_1.Category, entities_1.Account]),
        ],
        providers: [nlp_parser_service_1.NlpParserService, intent_classifier_service_1.IntentClassifierService, entity_linker_service_1.EntityLinkerService],
        exports: [nlp_parser_service_1.NlpParserService, intent_classifier_service_1.IntentClassifierService, entity_linker_service_1.EntityLinkerService],
    })
], NlpModule);
//# sourceMappingURL=nlp.module.js.map