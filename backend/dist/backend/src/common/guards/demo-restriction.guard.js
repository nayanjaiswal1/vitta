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
exports.DemoRestrictionGuard = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const block_demo_decorator_1 = require("../decorators/block-demo.decorator");
let DemoRestrictionGuard = class DemoRestrictionGuard {
    constructor(reflector) {
        this.reflector = reflector;
    }
    canActivate(context) {
        const blockDemo = this.reflector.getAllAndOverride(block_demo_decorator_1.BLOCK_DEMO_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);
        if (!blockDemo) {
            return true;
        }
        const request = context.switchToHttp().getRequest();
        const user = request.user;
        if (user?.isDemo) {
            throw new common_1.ForbiddenException('This action is not available in demo mode. Please create a free account to access all features.');
        }
        return true;
    }
};
exports.DemoRestrictionGuard = DemoRestrictionGuard;
exports.DemoRestrictionGuard = DemoRestrictionGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector])
], DemoRestrictionGuard);
//# sourceMappingURL=demo-restriction.guard.js.map