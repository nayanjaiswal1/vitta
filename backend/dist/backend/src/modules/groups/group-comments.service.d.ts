import { Repository } from 'typeorm';
import { LedgerComment, LedgerGroupMember } from '@database/entities';
declare const GroupComment: typeof LedgerComment;
type GroupComment = LedgerComment;
import { CreateGroupCommentDto, UpdateGroupCommentDto } from './dto/group-comment.dto';
import { NotificationsGateway } from '../notifications/notifications.gateway';
export declare class GroupCommentsService {
    private commentRepository;
    private memberRepository;
    private notificationsGateway;
    constructor(commentRepository: Repository<GroupComment>, memberRepository: Repository<LedgerGroupMember>, notificationsGateway: NotificationsGateway);
    private broadcastGroupEvent;
    create(groupId: string, userId: string, createDto: CreateGroupCommentDto): Promise<LedgerComment>;
    findAll(groupId: string, userId: string, transactionId?: string): Promise<LedgerComment[]>;
    findOne(id: string): Promise<LedgerComment>;
    update(id: string, userId: string, updateDto: UpdateGroupCommentDto): Promise<LedgerComment>;
    remove(id: string, userId: string): Promise<{
        success: boolean;
        message: string;
    }>;
    private checkMemberAccess;
}
export {};
