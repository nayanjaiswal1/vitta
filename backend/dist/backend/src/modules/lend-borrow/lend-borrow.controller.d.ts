import { LendBorrowService } from './lend-borrow.service';
import { CreateLendBorrowDto, UpdateLendBorrowDto, RecordPaymentDto } from './dto/lend-borrow.dto';
declare const LendBorrowStatus: {
    readonly SETTLED: "settled";
    readonly PARTIAL: "partial";
    readonly PENDING: "pending";
};
type LendBorrowStatus = (typeof LendBorrowStatus)[keyof typeof LendBorrowStatus];
declare const LendBorrowType: {
    readonly LEND: "lend";
    readonly BORROW: "borrow";
};
type LendBorrowType = (typeof LendBorrowType)[keyof typeof LendBorrowType];
export declare class LendBorrowController {
    private readonly lendBorrowService;
    constructor(lendBorrowService: LendBorrowService);
    create(userId: string, createDto: CreateLendBorrowDto): Promise<import("../../database/entities").LedgerEntry>;
    findAll(userId: string, status?: LendBorrowStatus): Promise<import("../../database/entities").LedgerEntry[]>;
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
    getUpcoming(userId: string): Promise<{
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
    findByType(userId: string, type: LendBorrowType): Promise<import("../../database/entities").LedgerEntry[]>;
    findOne(id: string, userId: string): Promise<import("../../database/entities").LedgerEntry>;
    update(id: string, userId: string, updateDto: UpdateLendBorrowDto): Promise<import("../../database/entities").LedgerEntry>;
    remove(id: string, userId: string): Promise<import("../../database/entities").LedgerEntry>;
    recordPayment(id: string, userId: string, paymentDto: RecordPaymentDto): Promise<import("../../database/entities").LedgerEntry>;
    markAsSettled(id: string, userId: string): Promise<import("../../database/entities").LedgerEntry>;
    convertToGroup(id: string, userId: string): Promise<{
        success: boolean;
        groupId: string;
        message: string;
    }>;
}
export {};
