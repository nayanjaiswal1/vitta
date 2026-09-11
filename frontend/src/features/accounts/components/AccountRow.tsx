import { AccountWithStatus, AccountActions as AccountActionsType } from '@/types/account.types';
import type { AccountType } from '@/types/entities';
import { AccountBadge } from './AccountBadge';
import { AccountActions } from './AccountActions';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Banknote,
  TrendingUp,
  Wallet,
  Landmark,
} from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';

// Map icon types based on exact design match
const getAccountIconDetails = (type: string) => {
  switch (type.toLowerCase()) {
    case 'credit_card':
    case 'card':
      return { Icon: CreditCard, color: 'text-destructive', bg: 'bg-destructive/10' };
    case 'cash':
      return { Icon: Banknote, color: 'text-success', bg: 'bg-success/10' };
    case 'investment':
      return { Icon: TrendingUp, color: 'text-brand', bg: 'bg-brand/10' };
    case 'checking':
    case 'savings':
    case 'bank':
      return { Icon: Landmark, color: 'text-primary', bg: 'bg-primary/10' };
    default:
      return { Icon: Wallet, color: 'text-muted-foreground', bg: 'bg-muted/10' };
  }
};

interface AccountRowProps {
  account: AccountWithStatus;
  onClick?: (id: string) => void;
  actions: AccountActionsType;
}

export function AccountRow({ account, onClick, actions }: AccountRowProps) {
  const { formatLocale } = useCurrency();
  const { Icon, color, bg } = getAccountIconDetails(account.type);

  return (
    <tr
      className="border-b border-border hover:bg-muted/10/50 transition-colors group cursor-pointer"
      onClick={() => onClick?.(account.id)}
    >
      <td className="px-6 py-4">
        <div className="flex items-center gap-4">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${bg} ${color}`}>
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-semibold text-muted-foreground group-hover:text-primary transition-colors">
                {account.name}
              </span>
              {account.reconciliationStatus === 'reconciled' ? (
                <CheckCircle2 className="w-4 h-4 text-success" />
              ) : (
                <AlertCircle className="w-4 h-4 text-warning" />
              )}
            </div>
            {account.bankName && (
              <div className="text-[12px] text-muted-foreground mt-0.5">{account.bankName}</div>
            )}
          </div>
        </div>
      </td>
      <td className="px-6 py-4">
        <AccountBadge type={account.type as AccountType} />
      </td>
      <td className="px-6 py-4">
        <span
          className={`text-[14px] font-bold ${Number(account.balance) < 0 ? 'text-destructive' : 'text-muted-foreground'}`}
        >
          {formatLocale(Number(account.balance))}
        </span>
      </td>
      <td className="px-6 py-4 text-right">
        <AccountActions account={account} actions={actions} variant="dropdown" />
      </td>
    </tr>
  );
}
