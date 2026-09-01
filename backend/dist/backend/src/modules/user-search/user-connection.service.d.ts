import { Repository } from 'typeorm';
import { UserConnection, User, Notification } from '@database/entities';
export declare class UserConnectionService {
    private userConnectionRepository;
    private userRepository;
    private notificationRepository;
    constructor(userConnectionRepository: Repository<UserConnection>, userRepository: Repository<User>, notificationRepository: Repository<Notification>);
    private normalisePair;
    createConnection(userId: string, targetUserId: string, _type?: string, message?: string): Promise<UserConnection>;
    acceptConnection(connectionId: string, userId: string): Promise<UserConnection>;
    rejectConnection(connectionId: string, userId: string): Promise<void>;
    blockUser(userId: string, targetUserId: string): Promise<void>;
    removeConnection(userId: string, connectionId: string): Promise<void>;
    getConnectionRequests(userId: string): Promise<UserConnection[]>;
    getSentRequests(userId: string): Promise<UserConnection[]>;
    getConnections(userId: string): Promise<UserConnection[]>;
    private sendConnectionRequestNotification;
    private sendConnectionAcceptedNotification;
}
