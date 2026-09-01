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
exports.UserCategoryPreference = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const category_entity_1 = require("./category.entity");
const user_entity_1 = require("./user.entity");
let UserCategoryPreference = class UserCategoryPreference extends base_entity_1.BaseEntity {
};
exports.UserCategoryPreference = UserCategoryPreference;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], UserCategoryPreference.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], UserCategoryPreference.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'category_id' }),
    __metadata("design:type", String)
], UserCategoryPreference.prototype, "categoryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => category_entity_1.Category, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'category_id' }),
    __metadata("design:type", category_entity_1.Category)
], UserCategoryPreference.prototype, "category", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'is_hidden' }),
    __metadata("design:type", Boolean)
], UserCategoryPreference.prototype, "isHidden", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true, name: 'sort_order' }),
    __metadata("design:type", Number)
], UserCategoryPreference.prototype, "sortOrder", void 0);
exports.UserCategoryPreference = UserCategoryPreference = __decorate([
    (0, typeorm_1.Entity)({ name: 'user_category_preferences' }),
    (0, typeorm_1.Index)('uq_user_category_preferences__user_id_category_id', ['userId', 'categoryId'], {
        unique: true,
    })
], UserCategoryPreference);
//# sourceMappingURL=user-category-preference.entity.js.map