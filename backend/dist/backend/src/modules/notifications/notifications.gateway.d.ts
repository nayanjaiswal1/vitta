import { OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { NotificationsService } from './notifications.service';
import { CreateNotificationDto } from './dto/notification.dto';
interface AuthenticatedSocket extends Socket {
    userId?: string;
}
export declare class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
    private readonly notificationsService;
    server: Server;
    private readonly logger;
    private userSockets;
    constructor(notificationsService: NotificationsService);
    handleConnection(client: AuthenticatedSocket): void;
    handleDisconnect(client: AuthenticatedSocket): void;
    handleAuthenticate(client: AuthenticatedSocket, userId: string): {
        success: boolean;
        message: string;
    };
    handleGetUnreadCount(client: AuthenticatedSocket): Promise<{
        error: string;
        count?: undefined;
    } | {
        count: number;
        error?: undefined;
    }>;
    sendNotificationToUser(userId: string, notification: any): Promise<void>;
    broadcastNotification(userId: string, createDto: CreateNotificationDto): Promise<import("../../database/entities").Notification>;
    broadcastGroupEvent(groupId: string, event: string, data: any): Promise<void>;
    broadcastPresence(groupId: string, userId: string, status: string): Promise<void>;
    handleJoinGroup(client: AuthenticatedSocket, groupId: string): {
        success: boolean;
        message: string;
    };
    handleLeaveGroup(client: AuthenticatedSocket, groupId: string): {
        success: boolean;
        message: string;
    };
}
export {};
