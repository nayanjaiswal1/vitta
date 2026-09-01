import { SoftDeletableEntity } from '../common/base.entity';
import { User } from './user.entity';
export declare class ChatConversation extends SoftDeletableEntity {
    userId: string;
    user: User;
    title: string | null;
    contextSnapshot: Record<string, unknown> | null;
    lastMessageAt: Date | null;
    isArchived: boolean;
}
