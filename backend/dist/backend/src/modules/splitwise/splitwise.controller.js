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
exports.SplitwiseController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const bull_1 = require("@nestjs/bull");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const public_decorator_1 = require("../../common/decorators/public.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const block_demo_decorator_1 = require("../../common/decorators/block-demo.decorator");
const splitwise_service_1 = require("./splitwise.service");
const splitwise_callback_dto_1 = require("./dto/splitwise-callback.dto");
const splitwise_connect_key_dto_1 = require("./dto/splitwise-connect-key.dto");
let SplitwiseController = class SplitwiseController {
    constructor(splitwiseService, queue) {
        this.splitwiseService = splitwiseService;
        this.queue = queue;
    }
    connect(userId) {
        return this.splitwiseService.getConnectUrl(userId);
    }
    async callbackGet(code, state, error) {
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
        if (error || !code || !state) {
            return { url: `${frontendUrl}/settings?tab=integrations&splitwise=error` };
        }
        try {
            await this.splitwiseService.handleCallback(code, state);
            return { url: `${frontendUrl}/settings?tab=integrations&splitwise=connected` };
        }
        catch {
            return { url: `${frontendUrl}/settings?tab=integrations&splitwise=error` };
        }
    }
    callbackPost(userId, dto) {
        return this.splitwiseService.handleCallback(dto.code, dto.state, userId);
    }
    connectWithApiKey(userId, dto) {
        return this.splitwiseService.connectWithApiKey(userId, dto.apiKey);
    }
    status(userId) {
        return this.splitwiseService.getStatus(userId);
    }
    async disconnect(userId) {
        await this.splitwiseService.disconnect(userId);
        return { message: 'Splitwise disconnected' };
    }
    async sync(userId) {
        const job = await this.queue.add('sync-user', { userId });
        return { queued: true, jobId: job.id };
    }
};
exports.SplitwiseController = SplitwiseController;
__decorate([
    (0, common_1.Get)('connect'),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get the Splitwise OAuth authorization URL' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SplitwiseController.prototype, "connect", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('callback'),
    (0, common_1.Redirect)(),
    (0, swagger_1.ApiOperation)({ summary: 'Splitwise OAuth callback (direct browser redirect)' }),
    __param(0, (0, common_1.Query)('code')),
    __param(1, (0, common_1.Query)('state')),
    __param(2, (0, common_1.Query)('error')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], SplitwiseController.prototype, "callbackGet", null);
__decorate([
    (0, common_1.Post)('callback'),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiOperation)({ summary: 'Splitwise OAuth callback (from the authenticated SPA page)' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, splitwise_callback_dto_1.SplitwiseCallbackDto]),
    __metadata("design:returntype", void 0)
], SplitwiseController.prototype, "callbackPost", null);
__decorate([
    (0, common_1.Post)('connect-key'),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiOperation)({ summary: 'Connect Splitwise using a personal API key instead of OAuth' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, splitwise_connect_key_dto_1.SplitwiseConnectKeyDto]),
    __metadata("design:returntype", void 0)
], SplitwiseController.prototype, "connectWithApiKey", null);
__decorate([
    (0, common_1.Get)('status'),
    (0, swagger_1.ApiOperation)({ summary: 'Get Splitwise connection status' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SplitwiseController.prototype, "status", null);
__decorate([
    (0, common_1.Delete)(),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiOperation)({
        summary: 'Disconnect Splitwise (deactivates the connection, keeps imported data)',
    }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], SplitwiseController.prototype, "disconnect", null);
__decorate([
    (0, common_1.Post)('sync'),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiOperation)({ summary: 'Enqueue a Splitwise sync for the current user' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], SplitwiseController.prototype, "sync", null);
exports.SplitwiseController = SplitwiseController = __decorate([
    (0, swagger_1.ApiTags)('Splitwise'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('splitwise'),
    __param(1, (0, bull_1.InjectQueue)('splitwise')),
    __metadata("design:paramtypes", [splitwise_service_1.SplitwiseService, Object])
], SplitwiseController);
//# sourceMappingURL=splitwise.controller.js.map