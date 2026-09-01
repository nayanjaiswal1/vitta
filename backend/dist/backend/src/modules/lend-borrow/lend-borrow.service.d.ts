import { Repository } from 'typeorm';
import { LedgerEntry, User, Notification } from '@database/entities';
type LendBorrowStatus = string;
declare const LendBorrowStatus: {
    readonly SETTLED: "settled";
    readonly PARTIAL: "partial";
    readonly PENDING: "pending";
};
type LendBorrowType = string;
declare const LendBorrowType: {
    readonly LEND: "lend";
    readonly BORROW: "borrow";
};
import { CreateLendBorrowDto, UpdateLendBorrowDto, RecordPaymentDto } from './dto/lend-borrow.dto';
import { GroupsService } from '../groups/groups.service';
import { InvitationsService } from '../invitations/invitations.service';
export declare class LendBorrowService {
    private lendBorrowRepository;
    private userRepository;
    private notificationRepository;
    private groupsService;
    private invitationsService;
    constructor(lendBorrowRepository: Repository<LedgerEntry>, userRepository: Repository<User>, notificationRepository: Repository<Notification>, groupsService: GroupsService, invitationsService: InvitationsService);
    create(userId: string, createDto: CreateLendBorrowDto): Promise<LedgerEntry>;
    findAll(userId: string, _status?: LendBorrowStatus): Promise<LedgerEntry[]>;
    findByType(userId: string, _type: LendBorrowType): Promise<LedgerEntry[]>;
    findOne(id: string, userId: string): Promise<LedgerEntry>;
    update(id: string, userId: string, updateDto: UpdateLendBorrowDto): Promise<LedgerEntry>;
    remove(id: string, userId: string): Promise<LedgerEntry>;
    recordPayment(id: string, userId: string, paymentDto: RecordPaymentDto): Promise<LedgerEntry>;
    markAsSettled(id: string, userId: string): Promise<LedgerEntry>;
    getSummary(userId: string): Promise<{
        lending: {
            total: number;
            outstanding: number;
            settled: number;
            count: number;
            pendingCount: number;
        };
        borrowing: {
            total: number;
            outstanding: number;
            settled: number;
            count: number;
            pendingCount: number;
        };
        netPosition: number;
    }>;
    getUpcomingDue(userId: string): Promise<{
        id: string;
        type: any;
        personName: any;
        amount: number;
        dueDate: any;
        description: string;
        daysUntilDue: number;
    }[]>;
    getOverdue(userId: string): Promise<{
        id: string;
        type: any;
        personName: any;
        amount: number;
        dueDate: any;
        description: string;
        daysOverdue: number;
    }[]>;
    convertToGroup(id: string, userId: string): Promise<{
        success: boolean;
        groupId: string;
        message: string;
    }>;
    private sendLendBorrowNotification;
    linkInvitationToRecord(invitationId: string, linkedUserId: string): Promise<void>;
}
export {};
