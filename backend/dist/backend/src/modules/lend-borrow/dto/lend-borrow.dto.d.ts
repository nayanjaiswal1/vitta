declare const LendBorrowType: {
    readonly LEND: "lend";
    readonly BORROW: "borrow";
};
type LendBorrowType = (typeof LendBorrowType)[keyof typeof LendBorrowType];
export declare class CreateLendBorrowDto {
    type: LendBorrowType;
    linkedUserId?: string;
    personName: string;
    personEmail?: string;
    personPhone?: string;
    isPlaceholder?: boolean;
    sendInvitation?: boolean;
    amount: number;
    date: string;
    dueDate?: string;
    description?: string;
    notes?: string;
    attachments?: string[];
    currency?: string;
    transactionId?: string;
}
export declare class UpdateLendBorrowDto {
    personName?: string;
    personEmail?: string;
    personPhone?: string;
    dueDate?: string;
    description?: string;
    notes?: string;
}
export declare class RecordPaymentDto {
    amount: number;
    date: string;
    notes?: string;
}
export {};
