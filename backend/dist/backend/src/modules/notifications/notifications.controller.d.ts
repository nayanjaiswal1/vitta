import { NotificationsService } from './notifications.service';
import { CreateNotificationDto, UpdateNotificationDto, MarkAsReadDto } from './dto/notification.dto';
import { NotificationStatus } from '@database/entities';
export declare class NotificationsController {
    private readonly notificationsService;
    constructor(notificationsService: NotificationsService);
    create(userId: string, createDto: CreateNotificationDto): Promise<import("@database/entities").Notification>;
    findAll(userId: string, status?: NotificationStatus): Promise<import("@database/entities").Notification[]>;
    getUnreadCount(userId: string): Promise<number>;
    findOne(id: string, userId: string): Promise<import("@database/entities").Notification>;
    update(id: string, userId: string, updateDto: UpdateNotificationDto): Promise<import("@database/entities").Notification>;
    remove(id: string, userId: string): Promise<import("@database/entities").Notification>;
    markAsRead(userId: string, markAsReadDto: MarkAsReadDto): Promise<import("@database/entities").Notification[]>;
    markAllAsRead(userId: string): Promise<{
        message: string;
    }>;
    deleteAll(userId: string): Promise<{
        message: string;
    }>;
}
