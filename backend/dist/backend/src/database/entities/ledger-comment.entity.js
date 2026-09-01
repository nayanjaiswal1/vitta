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
exports.LedgerComment = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const ledger_entry_entity_1 = require("./ledger-entry.entity");
const ledger_group_entity_1 = require("./ledger-group.entity");
const user_entity_1 = require("./user.entity");
let LedgerComment = class LedgerComment extends base_entity_1.SoftDeletableEntity {
};
exports.LedgerComment = LedgerComment;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'group_id' }),
    __metadata("design:type", String)
], LedgerComment.prototype, "groupId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => ledger_group_entity_1.LedgerGroup, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'group_id' }),
    __metadata("design:type", ledger_group_entity_1.LedgerGroup)
], LedgerComment.prototype, "group", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'entry_id' }),
    __metadata("design:type", String)
], LedgerComment.prototype, "entryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => ledger_entry_entity_1.LedgerEntry, { onDelete: 'CASCADE', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'entry_id' }),
    __metadata("design:type", ledger_entry_entity_1.LedgerEntry)
], LedgerComment.prototype, "entry", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'author_user_id' }),
    __metadata("design:type", String)
], LedgerComment.prototype, "authorUserId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'RESTRICT' }),
    (0, typeorm_1.JoinColumn)({ name: 'author_user_id' }),
    __metadata("design:type", user_entity_1.User)
], LedgerComment.prototype, "authorUser", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'parent_comment_id' }),
    __metadata("design:type", String)
], LedgerComment.prototype, "parentCommentId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => LedgerComment, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'parent_comment_id' }),
    __metadata("design:type", LedgerComment)
], LedgerComment.prototype, "parentComment", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text' }),
    __metadata("design:type", String)
], LedgerComment.prototype, "content", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'is_edited' }),
    __metadata("design:type", Boolean)
], LedgerComment.prototype, "isEdited", void 0);
exports.LedgerComment = LedgerComment = __decorate([
    (0, typeorm_1.Entity)({ name: 'ledger_comments' }),
    (0, typeorm_1.Index)(['groupId', 'createdAt']),
    (0, typeorm_1.Index)(['entryId'])
], LedgerComment);
//# sourceMappingURL=ledger-comment.entity.js.map