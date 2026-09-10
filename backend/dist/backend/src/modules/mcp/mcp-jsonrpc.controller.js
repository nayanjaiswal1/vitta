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
exports.McpJsonRpcController = void 0;
const common_1 = require("@nestjs/common");
const index_js_1 = require("@modelcontextprotocol/sdk/server/index.js");
const streamableHttp_js_1 = require("@modelcontextprotocol/sdk/server/streamableHttp.js");
const types_js_1 = require("@modelcontextprotocol/sdk/types.js");
const public_decorator_1 = require("../../common/decorators/public.decorator");
const mcp_service_1 = require("./mcp.service");
let McpJsonRpcController = class McpJsonRpcController {
    constructor(mcpService) {
        this.mcpService = mcpService;
    }
    async handlePost(req, res) {
        await this.handle(req, res);
    }
    async handleGet(req, res) {
        await this.handle(req, res);
    }
    async handleDelete(req, res) {
        await this.handle(req, res);
    }
    async handle(req, res) {
        const session = await this.mcpService.authenticate(req.headers['authorization'], undefined);
        if (!session) {
            const issuer = `${req.protocol}://${req.get('host')}`;
            res.setHeader('WWW-Authenticate', `Bearer resource_metadata="${issuer}/.well-known/oauth-protected-resource/mcp"`);
            res.status(401).json({ error: 'unauthorized' });
            return;
        }
        const server = new index_js_1.Server({ name: 'fms', version: '1.0.0' }, { capabilities: { tools: {} } });
        server.setRequestHandler(types_js_1.ListToolsRequestSchema, async () => ({
            tools: mcp_service_1.MCP_TOOLS.map((t) => ({
                name: t.name,
                description: t.description,
                inputSchema: t.inputSchema,
            })),
        }));
        server.setRequestHandler(types_js_1.CallToolRequestSchema, async (request) => {
            const { name, arguments: args } = request.params;
            return this.callToolSafely(name, args || {}, session);
        });
        const transport = new streamableHttp_js_1.StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
        res.on('close', () => {
            transport.close();
            server.close();
        });
        await server.connect(transport);
        await transport.handleRequest(req, res, req.body);
    }
    async callToolSafely(name, args, session) {
        const requiredScopes = this.mcpService.getToolRequiredScopes(name);
        const hasPermission = requiredScopes.every((scope) => session.permissions.includes(scope) || session.permissions.includes('admin'));
        if (!hasPermission) {
            return {
                content: [
                    { type: 'text', text: `Forbidden: requires ${requiredScopes.join(' or ')} permission` },
                ],
                isError: true,
            };
        }
        try {
            const result = await this.mcpService.callToolSafely(name, args, session);
            return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
        }
        catch (error) {
            return {
                content: [{ type: 'text', text: `Tool execution failed: ${error.message}` }],
                isError: true,
            };
        }
    }
};
exports.McpJsonRpcController = McpJsonRpcController;
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)({ passthrough: false })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], McpJsonRpcController.prototype, "handlePost", null);
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)({ passthrough: false })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], McpJsonRpcController.prototype, "handleGet", null);
__decorate([
    (0, common_1.Delete)(),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)({ passthrough: false })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], McpJsonRpcController.prototype, "handleDelete", null);
exports.McpJsonRpcController = McpJsonRpcController = __decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Controller)('mcp'),
    __metadata("design:paramtypes", [mcp_service_1.McpService])
], McpJsonRpcController);
//# sourceMappingURL=mcp-jsonrpc.controller.js.map