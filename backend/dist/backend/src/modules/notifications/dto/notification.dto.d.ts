import { NotificationKind, NotificationStatus } from '@database/entities';
export declare class CreateNotificationDto {
    title: string;
    message: string;
    type: NotificationKind;
    data?: Record<string, any>;
    link?: string;
}
export declare class UpdateNotificationDto {
    status?: NotificationStatus;
}
export declare class MarkAsReadDto {
    notificationIds: string[];
}
export declare class NotificationPreferencesDto {
    budgetAlerts?: boolean;
    groupReminders?: boolean;
    repaymentReminders?: boolean;
    aiInsights?: boolean;
}
