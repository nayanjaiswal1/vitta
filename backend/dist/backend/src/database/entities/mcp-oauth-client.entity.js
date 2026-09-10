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
exports.McpOAuthClient = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
let McpOAuthClient = class McpOAuthClient extends base_entity_1.BaseEntity {
};
exports.McpOAuthClient = McpOAuthClient;
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, name: 'client_id' }),
    __metadata("design:type", String)
], McpOAuthClient.prototype, "clientId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 200, name: 'client_name' }),
    __metadata("design:type", String)
], McpOAuthClient.prototype, "clientName", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', array: true, name: 'redirect_uris' }),
    __metadata("design:type", Array)
], McpOAuthClient.prototype, "redirectUris", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', array: true, default: () => "'{}'::text[]" }),
    __metadata("design:type", Array)
], McpOAuthClient.prototype, "scopes", void 0);
exports.McpOAuthClient = McpOAuthClient = __decorate([
    (0, typeorm_1.Entity)({ name: 'mcp_oauth_clients' }),
    (0, typeorm_1.Unique)(['clientId'])
], McpOAuthClient);
//# sourceMappingURL=mcp-oauth-client.entity.js.map