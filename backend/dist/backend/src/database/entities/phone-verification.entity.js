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
exports.PhoneVerification = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const enums_1 = require("./enums");
const user_entity_1 = require("./user.entity");
let PhoneVerification = class PhoneVerification extends base_entity_1.BaseEntity {
};
exports.PhoneVerification = PhoneVerification;
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 32 }),
    __metadata("design:type", String)
], PhoneVerification.prototype, "phone", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 80, name: 'code_hash' }),
    __metadata("design:type", String)
], PhoneVerification.prototype, "codeHash", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.PhoneVerificationKind,
        enumName: 'phone_verification_kind',
    }),
    __metadata("design:type", String)
], PhoneVerification.prototype, "kind", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'attempts' }),
    __metadata("design:type", Number)
], PhoneVerification.prototype, "attempts", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], PhoneVerification.prototype, "verified", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', name: 'expires_at' }),
    __metadata("design:type", Date)
], PhoneVerification.prototype, "expiresAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'user_id' }),
    __metadata("design:type", String)
], PhoneVerification.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], PhoneVerification.prototype, "user", void 0);
exports.PhoneVerification = PhoneVerification = __decorate([
    (0, typeorm_1.Entity)({ name: 'phone_verifications' }),
    (0, typeorm_1.Index)(['phone', 'kind']),
    (0, typeorm_1.Index)(['expiresAt'])
], PhoneVerification);
//# sourceMappingURL=phone-verification.entity.js.map