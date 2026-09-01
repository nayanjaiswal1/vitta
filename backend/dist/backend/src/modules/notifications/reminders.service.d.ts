import { Repository } from 'typeorm';
import { Reminder, ReminderStatus } from '@database/entities';
import { CreateReminderDto, UpdateReminderDto } from './dto/reminder.dto';
export declare class RemindersService {
    private reminderRepository;
    constructor(reminderRepository: Repository<Reminder>);
    create(userId: string, createDto: CreateReminderDto): Promise<Reminder[]>;
    findAll(userId: string, status?: ReminderStatus): Promise<Reminder[]>;
    findActive(userId: string): Promise<Reminder[]>;
    findOne(id: string, userId: string): Promise<Reminder>;
    update(id: string, userId: string, updateDto: UpdateReminderDto): Promise<Reminder>;
    remove(id: string, userId: string): Promise<Reminder>;
    markAsCompleted(id: string, userId: string): Promise<Reminder>;
    getUpcoming(userId: string, days?: number): Promise<Reminder[]>;
    getOverdue(userId: string): Promise<Reminder[]>;
    getDueToday(userId: string): Promise<Reminder[]>;
    getRemindersDueForNotification(): Promise<any[]>;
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
}
