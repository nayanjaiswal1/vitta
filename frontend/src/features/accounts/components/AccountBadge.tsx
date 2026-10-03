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

const TYPE_TINT: Record<string, string> = {
  wallet: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  bank: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  checking: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  savings: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  card: 'bg-rose-900/40 text-rose-300 border-rose-700/40',
  credit_card: 'bg-rose-900/40 text-rose-300 border-rose-700/40',
  cash: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  investment: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
};
const DEFAULT_TINT = 'bg-muted/10 text-muted-foreground border-border';

export function AccountBadge({ type, showIcon = true }: { type: AccountType; showIcon?: boolean }) {
  const displayType = type.replace(/_/g, ' ').toUpperCase();
  const Icon = getAccountIcon(type);

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold tracking-wider rounded border ${TYPE_TINT[type.toLowerCase()] ?? DEFAULT_TINT}`}
    >
      {showIcon && <Icon className="w-3.5 h-3.5" />}
      {displayType}
    </span>
  );
}
