import { AccountWithStatus, AccountActions as AccountActionsType } from '@/types/account.types';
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
import type { CurrencyCode } from '@/utils/currency';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AccountTypeCode, isCashAccount, getAccountSubtitle } from '../config/account-type-config';

// Map icon types based on exact design match
const getAccountIconDetails = (type: string) => {
  switch (type.toLowerCase() as AccountTypeCode) {
    case AccountTypeCode.CREDIT_CARD:
    case AccountTypeCode.CARD:
      return { Icon: CreditCard, color: 'text-destructive', bg: 'bg-destructive/10' };
    case AccountTypeCode.CASH:
      return { Icon: Banknote, color: 'text-success', bg: 'bg-success/10' };
    case AccountTypeCode.INVESTMENT:
      return { Icon: TrendingUp, color: 'text-brand', bg: 'bg-brand/10' };
    case AccountTypeCode.CHECKING:
    case AccountTypeCode.SAVINGS:
    case AccountTypeCode.BANK:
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
  const isArchived = account.isActive === false;
  const isCash = isCashAccount(account.type);
  const subtitle = getAccountSubtitle(account);

  return (
    <tr
      className={`border-b border-border hover:bg-muted/10/50 transition-colors group cursor-pointer ${isArchived ? 'opacity-60' : ''}`}
      onClick={() => onClick?.(account.id)}
    >
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div
            className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center ${bg} ${color}`}
          >
            <Icon className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-semibold text-muted-foreground group-hover:text-primary transition-colors">
                {account.name}
              </span>
              {isArchived ? (
                <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide rounded border border-border bg-muted/30 text-muted-foreground">
                  Archived
                </span>
              ) : isCash ? null : (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      {account.reconciliationStatus === 'reconciled' ? (
                        <CheckCircle2
                          className="w-4 h-4 text-success"
                          aria-label="Reconciled"
                        />
                      ) : (
                        <AlertCircle
                          className="w-4 h-4 text-warning"
                          aria-label="Not reconciled"
                        />
                      )}
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>
                        {account.reconciliationStatus === 'reconciled'
                          ? 'Reconciled'
                          : 'Not reconciled'}
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
            {subtitle && (
              <div className="text-[12px] text-muted-foreground mt-0.5">{subtitle}</div>
            )}
          </div>
        </div>
      </td>
      <td className="px-4 py-2.5">
        <span
          className={`text-[14px] font-bold ${Number(account.balance) < 0 ? 'text-destructive' : 'text-muted-foreground'}`}
        >
          {formatLocale(Number(account.balance), account.currency as CurrencyCode | undefined)}
        </span>
      </td>
      <td className="pl-4 pr-6 py-2.5 text-right">
        <AccountActions account={account} actions={actions} variant="dropdown" />
      </td>
    </tr>
  );
}
