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
exports.McpController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const public_decorator_1 = require("../../common/decorators/public.decorator");
const mcp_service_1 = require("./mcp.service");
let McpController = class McpController {
    constructor(mcpService) {
        this.mcpService = mcpService;
    }
    async listTools(auth, apiKey) {
        const session = await this.mcpService.authenticate(auth, apiKey);
        if (!session) {
            throw new common_1.HttpException('Unauthorized', common_1.HttpStatus.UNAUTHORIZED);
        }
        return this.mcpService.listToolsByCategory();
    }
    async callTool(request, auth, apiKey) {
        const session = await this.mcpService.authenticate(auth, apiKey);
        if (!session) {
            throw new common_1.HttpException('Unauthorized', common_1.HttpStatus.UNAUTHORIZED);
        }
        const { tool, arguments: args } = request;
        if (!tool) {
            throw new common_1.HttpException('Tool name is required', common_1.HttpStatus.BAD_REQUEST);
        }
        const requiredScopes = this.mcpService.getToolRequiredScopes(tool);
        const hasPermission = requiredScopes.every((scope) => session.permissions.includes(scope) || session.permissions.includes('admin'));
        if (!hasPermission) {
            throw new common_1.HttpException(`Forbidden: requires ${requiredScopes.join(' or ')} permission`, common_1.HttpStatus.FORBIDDEN);
        }
        try {
            const result = await this.mcpService.callTool(tool, args || {}, session);
            return {
                content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
            };
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException(`Tool execution failed: ${error.message}`, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    healthCheck() {
        return { status: 'ok', server: 'FMS AI Agent', version: '1.0.0', transport: 'http' };
    }
};
exports.McpController = McpController;
__decorate([
    (0, common_1.Get)('tools'),
    (0, swagger_1.ApiOperation)({ summary: 'List all available MCP tools' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'List of available tools' }),
    (0, swagger_1.ApiResponse)({ status: 401, description: 'Unauthorized' }),
    __param(0, (0, common_1.Headers)('authorization')),
    __param(1, (0, common_1.Headers)('x-agent-api-key')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], McpController.prototype, "listTools", null);
__decorate([
    (0, common_1.Post)('call'),
    (0, swagger_1.ApiOperation)({ summary: 'Call an MCP tool' }),
    (0, swagger_1.ApiHeader)({ name: 'Authorization', description: 'Bearer fms_<token>' }),
    (0, swagger_1.ApiHeader)({ name: 'x-agent-api-key', description: 'Agent API key' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Tool execution result' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Invalid request' }),
    (0, swagger_1.ApiResponse)({ status: 401, description: 'Unauthorized' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Forbidden - insufficient permissions' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Headers)('authorization')),
    __param(2, (0, common_1.Headers)('x-agent-api-key')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", Promise)
], McpController.prototype, "callTool", null);
__decorate([
    (0, common_1.Get)('health'),
    (0, swagger_1.ApiOperation)({ summary: 'Check MCP service health' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Service is healthy' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], McpController.prototype, "healthCheck", null);
exports.McpController = McpController = __decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Controller)('mcp/v1'),
    (0, swagger_1.ApiTags)('MCP (AI Agent Protocol) - legacy REST'),
    __metadata("design:paramtypes", [mcp_service_1.McpService])
], McpController);
//# sourceMappingURL=mcp.controller.js.map