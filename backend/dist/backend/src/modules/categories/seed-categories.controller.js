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
exports.SeedCategoriesController = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const roles_guard_1 = require("../../common/guards/roles.guard");
const entities_1 = require("../../database/entities");
const default_categories_seed_1 = require("../../database/seeds/default-categories.seed");
let SeedCategoriesController = class SeedCategoriesController {
    constructor(categoryRepository) {
        this.categoryRepository = categoryRepository;
    }
    async seedDefaultCategories() {
        const existingCount = await this.categoryRepository.count({
            where: { isDefault: true },
        });
        if (existingCount > 0) {
            return {
                message: 'Default categories already exist',
                count: existingCount,
            };
        }
        let createdCount = 0;
        for (const categoryData of default_categories_seed_1.defaultCategories) {
            const { children, ...parentData } = categoryData;
            const parent = this.categoryRepository.create({
                ...parentData,
                userId: null,
            });
            const savedParent = await this.categoryRepository.save(parent);
            createdCount++;
            if (children && children.length > 0) {
                for (const childData of children) {
                    const child = this.categoryRepository.create({
                        ...childData,
                        kind: parentData.kind || parentData.type,
                        isDefault: true,
                        userId: null,
                        parent: savedParent,
                    });
                    await this.categoryRepository.save(child);
                    createdCount++;
                }
            }
        }
        return {
            message: 'Default categories created successfully',
            count: createdCount,
        };
    }
};
exports.SeedCategoriesController = SeedCategoriesController;
__decorate([
    (0, common_1.Post)(),
    (0, roles_decorator_1.Roles)(entities_1.UserRole.ADMIN),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SeedCategoriesController.prototype, "seedDefaultCategories", null);
exports.SeedCategoriesController = SeedCategoriesController = __decorate([
    (0, common_1.Controller)('categories/seed'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Category)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], SeedCategoriesController);
//# sourceMappingURL=seed-categories.controller.js.map