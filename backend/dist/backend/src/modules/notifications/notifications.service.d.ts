import { Repository } from 'typeorm';
import { Notification, NotificationKind, NotificationStatus } from '@database/entities';
import { CreateNotificationDto, UpdateNotificationDto } from './dto/notification.dto';
export declare class NotificationsService {
    private notificationRepository;
    constructor(notificationRepository: Repository<Notification>);
    create(userId: string, createDto: CreateNotificationDto): Promise<Notification>;
    send(data: {
        userId: string;
        title: string;
        message: string;
        type?: NotificationKind;
        link?: string;
        metadata?: Record<string, any>;
    }): Promise<Notification[]>;
    findAll(userId: string, status?: NotificationStatus): Promise<Notification[]>;
    findOne(id: string, userId: string): Promise<Notification>;
    update(id: string, userId: string, updateDto: UpdateNotificationDto): Promise<Notification>;
    remove(id: string, userId: string): Promise<Notification>;
    markAsRead(notificationIds: string[], userId: string): Promise<Notification[]>;
    markAllAsRead(userId: string): Promise<{
        message: string;
    }>;
    getUnreadCount(userId: string): Promise<number>;
    deleteAll(userId: string): Promise<{
        message: string;
    }>;
    createBudgetAlert(userId: string, budgetId: string, budgetName: string, percentage: number): Promise<Notification>;
    createRepaymentDueAlert(userId: string, lendBorrowId: string, personName: string, amount: number, daysUntilDue: number): Promise<Notification>;
    createGroupSettlementAlert(userId: string, groupId: string, groupName: string, amount: number): Promise<Notification>;
}
