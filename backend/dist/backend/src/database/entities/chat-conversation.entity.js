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
exports.ChatConversation = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const user_entity_1 = require("./user.entity");
let ChatConversation = class ChatConversation extends base_entity_1.SoftDeletableEntity {
};
exports.ChatConversation = ChatConversation;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], ChatConversation.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], ChatConversation.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", String)
], ChatConversation.prototype, "title", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true, name: 'context_snapshot' }),
    __metadata("design:type", Object)
], ChatConversation.prototype, "contextSnapshot", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'last_message_at' }),
    __metadata("design:type", Date)
], ChatConversation.prototype, "lastMessageAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'is_archived' }),
    __metadata("design:type", Boolean)
], ChatConversation.prototype, "isArchived", void 0);
exports.ChatConversation = ChatConversation = __decorate([
    (0, typeorm_1.Entity)({ name: 'chat_conversations' }),
    (0, typeorm_1.Index)(['userId', 'createdAt'])
], ChatConversation);
//# sourceMappingURL=chat-conversation.entity.js.map