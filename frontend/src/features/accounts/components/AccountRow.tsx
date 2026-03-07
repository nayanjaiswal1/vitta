import { AccountWithStatus } from '../types';
import { AccountBadge } from './AccountBadge';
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
      return { Icon: CreditCard, color: 'text-rose-600', bg: 'bg-rose-50' };
    case 'cash':
      return { Icon: Banknote, color: 'text-emerald-600', bg: 'bg-emerald-50' };
    case 'investment':
      return { Icon: TrendingUp, color: 'text-fuchsia-600', bg: 'bg-fuchsia-50' };
    case 'checking':
    case 'savings':
    case 'bank':
      return { Icon: Landmark, color: 'text-blue-600', bg: 'bg-blue-50' };
    default:
      return { Icon: Wallet, color: 'text-gray-600', bg: 'bg-gray-50' };
  }
};

interface AccountRowProps {
  account: AccountWithStatus;
  onClick?: (id: string) => void;
}

export function AccountRow({ account, onClick }: AccountRowProps) {
  const { formatLocale } = useCurrency();
  const { Icon, color, bg } = getAccountIconDetails(account.type);

  return (
    <tr
      className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors group cursor-pointer"
      onClick={() => onClick?.(account.id)}
    >
      <td className="px-6 py-4">
        <div className="flex items-center gap-4">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${bg} ${color}`}>
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                {account.name}
              </span>
              {account.reconciliationStatus === 'reconciled' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-500" />
              )}
            </div>
            {account.bankName && (
              <div className="text-[12px] text-gray-500 mt-0.5">{account.bankName}</div>
            )}
          </div>
        </div>
      </td>
      <td className="px-6 py-4">
        <AccountBadge type={account.type} />
      </td>
      <td className="px-6 py-4">
        <span
          className={`text-[14px] font-bold ${Number(account.balance) < 0 ? 'text-rose-600' : 'text-gray-900'}`}
        >
          {formatLocale(Number(account.balance))}
        </span>
      </td>
      <td className="px-6 py-4 text-right" />
    </tr>
  );
}
