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
exports.GroupCommentsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const GroupComment = entities_1.LedgerComment;
const notifications_gateway_1 = require("../notifications/notifications.gateway");
let GroupCommentsService = class GroupCommentsService {
    constructor(commentRepository, memberRepository, notificationsGateway) {
        this.commentRepository = commentRepository;
        this.memberRepository = memberRepository;
        this.notificationsGateway = notificationsGateway;
    }
    async broadcastGroupEvent(groupId, event, data) {
        if (this.notificationsGateway) {
            await this.broadcastGroupEvent(groupId, event, data);
        }
    }
    async create(groupId, userId, createDto) {
        await this.checkMemberAccess(groupId, userId);
        const comment = this.commentRepository.create({
            content: createDto.content,
            parentCommentId: createDto.parentCommentId || null,
            entryId: createDto.transactionId || null,
            groupId,
            authorUserId: userId,
        });
        const saved = await this.commentRepository.save(comment);
        await this.broadcastGroupEvent(groupId, 'comment:created', {
            comment: saved,
            userId,
            timestamp: new Date().toISOString(),
        });
        return this.findOne(saved.id);
    }
    async findAll(groupId, userId, transactionId) {
        await this.checkMemberAccess(groupId, userId);
        const where = { groupId };
        if (transactionId) {
            where.transactionId = transactionId;
        }
        return this.commentRepository.find({
            where,
            relations: ['user', 'parentComment'],
            order: { createdAt: 'ASC' },
        });
    }
    async findOne(id) {
        const comment = await this.commentRepository.findOne({
            where: { id },
            relations: ['user', 'parentComment'],
        });
        if (!comment) {
            throw new common_1.NotFoundException('Comment not found');
        }
        return comment;
    }
    async update(id, userId, updateDto) {
        const comment = await this.commentRepository.findOne({
            where: { id },
        });
        if (!comment) {
            throw new common_1.NotFoundException('Comment not found');
        }
        if (comment.authorUserId !== userId) {
            throw new common_1.ForbiddenException('You can only edit your own comments');
        }
        comment.content = updateDto.content;
        comment.isEdited = true;
        const updated = await this.commentRepository.save(comment);
        await this.broadcastGroupEvent(comment.groupId, 'comment:updated', {
            comment: updated,
            userId,
            timestamp: new Date().toISOString(),
        });
        return this.findOne(updated.id);
    }
    async remove(id, userId) {
        const comment = await this.commentRepository.findOne({
            where: { id },
        });
        if (!comment) {
            throw new common_1.NotFoundException('Comment not found');
        }
        const member = await this.memberRepository.findOne({
            where: { groupId: comment.groupId, userId },
        });
        if (!member) {
            throw new common_1.ForbiddenException('You are not a member of this group');
        }
        if (comment.authorUserId !== userId && member.role !== 'admin') {
            throw new common_1.ForbiddenException('You can only delete your own comments or be a group admin');
        }
        await this.commentRepository.softDelete(comment.id);
        await this.broadcastGroupEvent(comment.groupId, 'comment:deleted', {
            commentId: id,
            userId,
            timestamp: new Date().toISOString(),
        });
        return { success: true, message: 'Comment deleted successfully' };
    }
    async checkMemberAccess(groupId, userId) {
        const member = await this.memberRepository.findOne({
            where: { groupId, userId },
        });
        if (!member) {
            throw new common_1.ForbiddenException('You are not a member of this group');
        }
        return member;
    }
};
exports.GroupCommentsService = GroupCommentsService;
exports.GroupCommentsService = GroupCommentsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(GroupComment)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.LedgerGroupMember)),
    __param(2, (0, common_1.Optional)()),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        notifications_gateway_1.NotificationsGateway])
], GroupCommentsService);
//# sourceMappingURL=group-comments.service.js.map