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
exports.DeletedUser = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const transformers_1 = require("../common/transformers");
let DeletedUser = class DeletedUser extends base_entity_1.BaseEntity {
};
exports.DeletedUser = DeletedUser;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'original_user_id' }),
    __metadata("design:type", String)
], DeletedUser.prototype, "originalUserId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", String)
], DeletedUser.prototype, "reason", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        nullable: true,
        name: 'encrypted_metadata',
        transformer: transformers_1.encryptedTransformer,
    }),
    __metadata("design:type", String)
], DeletedUser.prototype, "encryptedMetadata", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', name: 'deleted_at' }),
    __metadata("design:type", Date)
], DeletedUser.prototype, "deletedAt", void 0);
exports.DeletedUser = DeletedUser = __decorate([
    (0, typeorm_1.Entity)({ name: 'deleted_users' }),
    (0, typeorm_1.Index)(['originalUserId'], { unique: true })
], DeletedUser);
//# sourceMappingURL=deleted-user.entity.js.map