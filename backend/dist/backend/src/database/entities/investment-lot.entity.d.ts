import { SoftDeletableEntity } from '../common/base.entity';
import { Account } from './account.entity';
import { InvestmentInstrument } from './enums';
import { User } from './user.entity';
export declare class InvestmentLot extends SoftDeletableEntity {
    userId: string;
    user: User;
    accountId: string;
    account: Account;
    name: string;
    symbol: string | null;
    instrument: InvestmentInstrument;
    quantity: string;
    investedAmount: number;
    currentValue: number;
    currency: string;
    purchaseDate: Date;
    maturityDate: Date | null;
    broker: string | null;
    externalAccountRef: string | null;
    priceUpdatedAt: Date | null;
    metadata: Record<string, unknown> | null;
    notes: string | null;
}
