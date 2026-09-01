import { BaseEntity } from '../common/base.entity';
import { PrivacyRuleKind } from './enums';
import { Household } from './household.entity';
import { User } from './user.entity';
export declare class TransactionPrivacyRule extends BaseEntity {
    householdId: string;
    household: Household;
    userId: string;
    user: User;
    kind: PrivacyRuleKind;
    condition: Record<string, unknown>;
    hiddenFrom: string[];
    priority: number;
    isActive: boolean;
}
