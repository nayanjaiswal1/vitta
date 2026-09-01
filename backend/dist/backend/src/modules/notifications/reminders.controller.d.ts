import { RemindersService } from './reminders.service';
import { CreateReminderDto, UpdateReminderDto } from './dto/reminder.dto';
import { ReminderStatus } from '@database/entities';
export declare class RemindersController {
    private readonly remindersService;
    constructor(remindersService: RemindersService);
    create(userId: string, createDto: CreateReminderDto): Promise<import("@database/entities").Reminder[]>;
    findAll(userId: string, status?: ReminderStatus): Promise<import("@database/entities").Reminder[]>;
    getSummary(userId: string): Promise<{
        totalActive: number;
        overdue: number;
        upcomingWeek: number;
        byType: {
            bill: number;
            repayment: number;
            goal: number;
            custom: number;
        };
    }>;
    getUpcoming(userId: string, days?: number): Promise<import("@database/entities").Reminder[]>;
    getOverdue(userId: string): Promise<import("@database/entities").Reminder[]>;
    getDueToday(userId: string): Promise<import("@database/entities").Reminder[]>;
    findOne(id: string, userId: string): Promise<import("@database/entities").Reminder>;
    update(id: string, userId: string, updateDto: UpdateReminderDto): Promise<import("@database/entities").Reminder>;
    remove(id: string, userId: string): Promise<import("@database/entities").Reminder>;
    markAsCompleted(id: string, userId: string): Promise<import("@database/entities").Reminder>;
}
