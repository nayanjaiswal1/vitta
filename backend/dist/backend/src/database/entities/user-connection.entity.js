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
exports.UserConnection = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const enums_1 = require("./enums");
const user_entity_1 = require("./user.entity");
let UserConnection = class UserConnection extends base_entity_1.BaseEntity {
};
exports.UserConnection = UserConnection;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id_low' }),
    __metadata("design:type", String)
], UserConnection.prototype, "userIdLow", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id_low' }),
    __metadata("design:type", user_entity_1.User)
], UserConnection.prototype, "userLow", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id_high' }),
    __metadata("design:type", String)
], UserConnection.prototype, "userIdHigh", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id_high' }),
    __metadata("design:type", user_entity_1.User)
], UserConnection.prototype, "userHigh", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'initiated_by_user_id' }),
    __metadata("design:type", String)
], UserConnection.prototype, "initiatedByUserId", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.ConnectionStatus,
        default: enums_1.ConnectionStatus.PENDING,
        enumName: 'connection_status',
    }),
    __metadata("design:type", String)
], UserConnection.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], UserConnection.prototype, "message", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'accepted_at' }),
    __metadata("design:type", Date)
], UserConnection.prototype, "acceptedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'blocked_at' }),
    __metadata("design:type", Date)
], UserConnection.prototype, "blockedAt", void 0);
exports.UserConnection = UserConnection = __decorate([
    (0, typeorm_1.Entity)({ name: 'user_connections' }),
    (0, typeorm_1.Unique)('uq_user_connections__user_pair', ['userIdLow', 'userIdHigh']),
    (0, typeorm_1.Index)(['userIdLow', 'status']),
    (0, typeorm_1.Index)(['userIdHigh', 'status']),
    (0, typeorm_1.Check)(`"user_id_low" < "user_id_high"`)
], UserConnection);
//# sourceMappingURL=user-connection.entity.js.map