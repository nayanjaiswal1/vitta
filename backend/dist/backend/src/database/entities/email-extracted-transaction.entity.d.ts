import { BaseEntity } from '../common/base.entity';
import { EmailMessage } from './email-message.entity';
import { TransactionType } from './enums';
import { Transaction } from './transaction.entity';
export declare class EmailExtractedTransaction extends BaseEntity {
    emailMessageId: string;
    emailMessage: EmailMessage;
    amount: number;
    currency: string;
    transactionDate: Date;
    description: string;
    merchantName: string | null;
    type: TransactionType;
    confidence: number;
    committedTransactionId: string | null;
    committedTransaction: Transaction | null;
    aiProvider: string;
    aiModel: string | null;
    rawData: Record<string, unknown> | null;
    userEdits: Record<string, unknown> | null;
}
