import { Injectable, NotFoundException, ForbiddenException, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LedgerComment, LedgerGroupMember } from '@database/entities';
// TODO: GroupComment → LedgerComment
const GroupComment = LedgerComment;
type GroupComment = LedgerComment;
import { CreateGroupCommentDto, UpdateGroupCommentDto } from './dto/group-comment.dto';
import { NotificationsGateway } from '../notifications/notifications.gateway';

/** Loads the author's name and photo only, never the rest of their account. */
const WITH_AUTHOR = {
  relations: { authorUser: true, parentComment: true },
  select: { authorUser: { id: true, firstName: true, lastName: true, photoUrl: true } },
} as const;

@Injectable()
export class GroupCommentsService {
  constructor(
    @InjectRepository(GroupComment)
    private commentRepository: Repository<GroupComment>,
    @InjectRepository(LedgerGroupMember)
    private memberRepository: Repository<LedgerGroupMember>,
    @Optional() private notificationsGateway: NotificationsGateway,
  ) {}

  // Helper method to safely broadcast events when WebSocket is enabled
  private async broadcastGroupEvent(groupId: string, event: string, data: any) {
    if (this.notificationsGateway) {
      await this.notificationsGateway.broadcastGroupEvent(groupId, event, data);
    }
  }

  async create(groupId: string, userId: string, createDto: CreateGroupCommentDto) {
    // Check if user is a member of the group
    await this.checkMemberAccess(groupId, userId);

    const comment = this.commentRepository.create({
      content: createDto.content,
      parentCommentId: createDto.parentCommentId || null,
      entryId: (createDto as any).transactionId || null, // transactionId maps to entryId
      groupId,
      authorUserId: userId,
    });

    const saved = await this.commentRepository.save(comment);

    // Broadcast comment to all group members
    await this.broadcastGroupEvent(groupId, 'comment:created', {
      comment: saved,
      userId,
      timestamp: new Date().toISOString(),
    });

    return this.findOne(saved.id);
  }

  async findAll(groupId: string, userId: string, transactionId?: string) {
    await this.checkMemberAccess(groupId, userId);

    return this.commentRepository.find({
      where: { groupId, entryId: transactionId },
      ...WITH_AUTHOR,
      order: { createdAt: 'ASC' },
    });
  }

  async findOne(id: string) {
    const comment = await this.commentRepository.findOne({
      where: { id },
      ...WITH_AUTHOR,
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    return comment;
  }

  async update(id: string, userId: string, updateDto: UpdateGroupCommentDto) {
    const comment = await this.commentRepository.findOne({
      where: { id },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    if (comment.authorUserId !== userId) {
      throw new ForbiddenException('You can only edit your own comments');
    }

    comment.content = updateDto.content;
    comment.isEdited = true;
    const updated = await this.commentRepository.save(comment);

    // Broadcast update
    await this.broadcastGroupEvent(comment.groupId, 'comment:updated', {
      comment: updated,
      userId,
      timestamp: new Date().toISOString(),
    });

    return this.findOne(updated.id);
  }

  async remove(id: string, userId: string) {
    const comment = await this.commentRepository.findOne({
      where: { id },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    // Check if user is the comment author or group admin
    const member = await this.memberRepository.findOne({
      where: { groupId: comment.groupId, userId },
    });

    if (!member) {
      throw new ForbiddenException('You are not a member of this group');
    }

    if (comment.authorUserId !== userId && member.role !== 'admin') {
      throw new ForbiddenException('You can only delete your own comments or be a group admin');
    }

    await this.commentRepository.softDelete(comment.id);

    // Broadcast deletion
    await this.broadcastGroupEvent(comment.groupId, 'comment:deleted', {
      commentId: id,
      userId,
      timestamp: new Date().toISOString(),
    });

    return { success: true, message: 'Comment deleted successfully' };
  }

  private async checkMemberAccess(groupId: string, userId: string) {
    const member = await this.memberRepository.findOne({
      where: { groupId, userId },
    });

    if (!member) {
      throw new ForbiddenException('You are not a member of this group');
    }

    return member;
  }
}
