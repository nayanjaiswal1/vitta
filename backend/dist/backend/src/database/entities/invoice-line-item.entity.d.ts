import { BaseEntity } from '../common/base.entity';
import { Invoice } from './invoice.entity';
export declare class InvoiceLineItem extends BaseEntity {
    invoiceId: string;
    invoice: Invoice;
    description: string;
    quantity: number;
    unitPrice: number;
    amount: number;
    sortOrder: number;
}
