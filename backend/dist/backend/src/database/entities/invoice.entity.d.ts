import { BaseEntity } from '../common/base.entity';
import { BillingCycle, InvoiceStatus, SubscriptionTier } from './enums';
import { InvoiceLineItem } from './invoice-line-item.entity';
import { User } from './user.entity';
export declare class Invoice extends BaseEntity {
    userId: string;
    user: User;
    invoiceNumber: string;
    stripeInvoiceId: string | null;
    status: InvoiceStatus;
    tier: SubscriptionTier;
    billingCycle: BillingCycle;
    subtotal: number;
    tax: number;
    discount: number;
    total: number;
    currency: string;
    periodStart: Date;
    periodEnd: Date;
    dueDate: Date | null;
    paidAt: Date | null;
    paymentMethod: string | null;
    receiptUrl: string | null;
    pdfUrl: string | null;
    metadata: Record<string, unknown> | null;
    lineItems: InvoiceLineItem[];
}
