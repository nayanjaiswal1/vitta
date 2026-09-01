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
exports.Invitation = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const transformers_1 = require("../common/transformers");
const enums_1 = require("./enums");
const user_entity_1 = require("./user.entity");
let Invitation = class Invitation extends base_entity_1.BaseEntity {
};
exports.Invitation = Invitation;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'invited_by_user_id' }),
    __metadata("design:type", String)
], Invitation.prototype, "invitedByUserId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'invited_by_user_id' }),
    __metadata("design:type", user_entity_1.User)
], Invitation.prototype, "invitedByUser", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'citext' }),
    __metadata("design:type", String)
], Invitation.prototype, "email", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 32, nullable: true }),
    __metadata("design:type", String)
], Invitation.prototype, "phone", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true, name: 'invited_name' }),
    __metadata("design:type", String)
], Invitation.prototype, "invitedName", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.InvitationStatus,
        default: enums_1.InvitationStatus.PENDING,
        enumName: 'invitation_status',
    }),
    __metadata("design:type", String)
], Invitation.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.InvitationKind, enumName: 'invitation_kind' }),
    __metadata("design:type", String)
], Invitation.prototype, "kind", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'target_id' }),
    __metadata("design:type", String)
], Invitation.prototype, "targetId", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'varchar',
        length: 64,
        name: 'token_hash',
        transformer: transformers_1.hashedTokenTransformer,
    }),
    __metadata("design:type", String)
], Invitation.prototype, "tokenHash", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', name: 'expires_at' }),
    __metadata("design:type", Date)
], Invitation.prototype, "expiresAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'accepted_at' }),
    __metadata("design:type", Date)
], Invitation.prototype, "acceptedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'accepted_by_user_id' }),
    __metadata("design:type", String)
], Invitation.prototype, "acceptedByUserId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'accepted_by_user_id' }),
    __metadata("design:type", user_entity_1.User)
], Invitation.prototype, "acceptedByUser", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], Invitation.prototype, "message", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], Invitation.prototype, "metadata", void 0);
exports.Invitation = Invitation = __decorate([
    (0, typeorm_1.Entity)({ name: 'invitations' }),
    (0, typeorm_1.Index)(['email', 'kind', 'status']),
    (0, typeorm_1.Index)(['invitedByUserId', 'status']),
    (0, typeorm_1.Index)(['tokenHash'], { unique: true }),
    (0, typeorm_1.Index)(['targetId'])
], Invitation);
//# sourceMappingURL=invitation.entity.js.map