import { ReminderKind, ReminderStatus } from '@database/entities';
declare const ReminderType: typeof ReminderKind;
type ReminderType = ReminderKind;
type ReminderFrequency = string;
declare const ReminderFrequency: {
    readonly MONTHLY: "monthly";
    readonly WEEKLY: "weekly";
    readonly DAILY: "daily";
    readonly YEARLY: "yearly";
};
export declare class CreateReminderDto {
    title: string;
    description?: string;
    type: ReminderType;
    dueDate: string;
    frequency?: ReminderFrequency;
    amount?: number;
    currency?: string;
    notificationEnabled?: boolean;
    notifyDaysBefore?: number;
    categoryId?: string;
    accountId?: string;
    lendBorrowId?: string;
}
export declare class UpdateReminderDto {
    title?: string;
    description?: string;
    dueDate?: string;
    frequency?: ReminderFrequency;
    amount?: number;
    status?: ReminderStatus;
    notificationEnabled?: boolean;
    notifyDaysBefore?: number;
}
export {};
