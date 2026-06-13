import { AccountType } from '@/types/entities';
import { CreditCard, Banknote, TrendingUp, Landmark, Wallet } from 'lucide-react';

const getAccountIcon = (type: string) => {
  switch (type.toLowerCase()) {
    case 'credit_card':
    case 'card':
      return CreditCard;
    case 'cash':
      return Banknote;
    case 'investment':
      return TrendingUp;
    case 'checking':
    case 'savings':
    case 'bank':
      return Landmark;
    default:
      return Wallet;
  }
};

export function AccountBadge({ type }: { type: AccountType }) {
  const displayType = type.replace(/_/g, ' ').toUpperCase();
  const Icon = getAccountIcon(type);

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-muted-foreground bg-muted/10 rounded border border-border">
      <Icon className="w-3.5 h-3.5" />
      {displayType}
    </span>
  );
}
