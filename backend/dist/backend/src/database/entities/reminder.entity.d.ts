import { SoftDeletableEntity } from '../common/base.entity';
import { Account } from './account.entity';
import { Category } from './category.entity';
import { ReminderKind, ReminderStatus } from './enums';
import { RecurrenceRule } from './recurrence-rule.entity';
import { User } from './user.entity';
export declare class Reminder extends SoftDeletableEntity {
    userId: string;
    user: User;
    title: string;
    description: string | null;
    kind: ReminderKind;
    dueDate: Date;
    recurrenceRuleId: string | null;
    recurrenceRule: RecurrenceRule | null;
    amount: number | null;
    currency: string;
    status: ReminderStatus;
    notificationEnabled: boolean;
    notifyDaysBefore: number;
    categoryId: string | null;
    category: Category | null;
    accountId: string | null;
    account: Account | null;
    ledgerEntryId: string | null;
    lastNotifiedAt: Date | null;
}
