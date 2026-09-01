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
exports.OwnershipGuard = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const typeorm_1 = require("typeorm");
const ownership_decorator_1 = require("../decorators/ownership.decorator");
let OwnershipGuard = class OwnershipGuard {
    constructor(reflector, dataSource) {
        this.reflector = reflector;
        this.dataSource = dataSource;
    }
    async canActivate(context) {
        const ownershipMetadata = this.reflector.get(ownership_decorator_1.OWNERSHIP_KEY, context.getHandler());
        if (!ownershipMetadata) {
            return true;
        }
        const request = context.switchToHttp().getRequest();
        const user = request.user;
        const ownerParam = this.reflector.get(ownership_decorator_1.OWNERSHIP_KEY + ':param', context.getHandler());
        const ownerField = this.reflector.get(ownership_decorator_1.OWNERSHIP_KEY + ':field', context.getHandler());
        const idParam = ownerParam || ownershipMetadata.idParam || 'id';
        const entityId = request.params[idParam];
        if (!user || !entityId) {
            return false;
        }
        const repository = this.dataSource.getRepository(ownershipMetadata.entity);
        const entity = await repository.findOne({
            where: { id: entityId },
        });
        if (!entity) {
            throw new common_1.NotFoundException(`Entity not found`);
        }
        const fieldToCheck = ownerField || ownershipMetadata.ownerField || 'userId';
        const entityAny = entity;
        const ownerId = entityAny[fieldToCheck] || (entityAny.user && entityAny.user.id);
        if (!ownerId || ownerId !== user.id) {
            throw new common_1.ForbiddenException(`You do not own this resource`);
        }
        return true;
    }
};
exports.OwnershipGuard = OwnershipGuard;
exports.OwnershipGuard = OwnershipGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector,
        typeorm_1.DataSource])
], OwnershipGuard);
//# sourceMappingURL=ownership.guard.js.map