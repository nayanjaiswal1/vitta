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
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatementParserPluginRegistryService = void 0;
const common_1 = require("@nestjs/common");
const regex_statement_parser_plugin_1 = require("./regex-statement-parser.plugin");
const table_statement_parser_plugin_1 = require("./table-statement-parser.plugin");
const credit_card_statement_parser_plugin_1 = require("./credit-card-statement-parser.plugin");
const onecard_statement_parser_plugin_1 = require("./onecard-statement-parser.plugin");
let StatementParserPluginRegistryService = class StatementParserPluginRegistryService {
    constructor(regexPlugin, tablePlugin, creditCardPlugin, oneCardPlugin) {
        this.plugins = [oneCardPlugin, creditCardPlugin, tablePlugin, regexPlugin];
    }
    async rank(document) {
        const scored = await Promise.all(this.plugins.map(async (plugin) => ({
            plugin,
            score: await plugin.supports(document),
        })));
        return scored
            .sort((left, right) => right.score - left.score)
            .filter((entry) => entry.score > 0)
            .map((entry) => entry.plugin);
    }
};
exports.StatementParserPluginRegistryService = StatementParserPluginRegistryService;
exports.StatementParserPluginRegistryService = StatementParserPluginRegistryService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [regex_statement_parser_plugin_1.RegexStatementParserPlugin,
        table_statement_parser_plugin_1.TableStatementParserPlugin,
        credit_card_statement_parser_plugin_1.CreditCardStatementParserPlugin,
        onecard_statement_parser_plugin_1.OneCardStatementParserPlugin])
], StatementParserPluginRegistryService);
//# sourceMappingURL=statement-parser-plugin-registry.service.js.map