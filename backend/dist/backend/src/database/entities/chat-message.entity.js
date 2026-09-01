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
exports.ChatMessage = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const enums_1 = require("./enums");
const chat_conversation_entity_1 = require("./chat-conversation.entity");
let ChatMessage = class ChatMessage extends base_entity_1.BaseEntity {
};
exports.ChatMessage = ChatMessage;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'conversation_id' }),
    __metadata("design:type", String)
], ChatMessage.prototype, "conversationId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => chat_conversation_entity_1.ChatConversation, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'conversation_id' }),
    __metadata("design:type", chat_conversation_entity_1.ChatConversation)
], ChatMessage.prototype, "conversation", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.ChatMessageRole,
        enumName: 'chat_message_role',
    }),
    __metadata("design:type", String)
], ChatMessage.prototype, "role", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text' }),
    __metadata("design:type", String)
], ChatMessage.prototype, "content", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.AIProvider,
        enumName: 'ai_provider',
        nullable: true,
    }),
    __metadata("design:type", String)
], ChatMessage.prototype, "provider", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true, name: 'model_used' }),
    __metadata("design:type", String)
], ChatMessage.prototype, "modelUsed", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true, name: 'tokens_used' }),
    __metadata("design:type", Number)
], ChatMessage.prototype, "tokensUsed", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true, name: 'tool_calls' }),
    __metadata("design:type", Array)
], ChatMessage.prototype, "toolCalls", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], ChatMessage.prototype, "metadata", void 0);
exports.ChatMessage = ChatMessage = __decorate([
    (0, typeorm_1.Entity)({ name: 'chat_messages' }),
    (0, typeorm_1.Index)(['conversationId', 'createdAt'])
], ChatMessage);
//# sourceMappingURL=chat-message.entity.js.map