import { memo } from 'react';
import { ArrowDownRight, ArrowLeftRight, ArrowUpRight } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { DynamicIcon } from '@/components/ui/DynamicIcon';
import { getMerchantLogo } from '@/lib/brand-logos';
import type { Transaction } from '@/types/entities';
import { getCategoryIcon } from '../utils/transactionIcons';
import { isInflow, transactionKind } from '../utils/transactionKind';

interface TransactionIconProps {
  transaction: Pick<Transaction, 'type' | 'amount' | 'merchantName' | 'aiIconKey' | 'category'>;
  size?: 'sm' | 'md';
}

const SIZES = {
  sm: { tile: 'h-8 w-8', logo: 'h-8 w-8 p-1', icon: 'h-4 w-4' },
  md: { tile: 'h-10 w-10', logo: 'h-10 w-10 p-1.5', icon: 'h-5 w-5' },
};

/**
 * The merchant's logo when it's recognised (Swiggy, Amazon…); otherwise the AI-picked or
 * category icon, else an in/out arrow — on a tile coloured by money in, out or moved.
 */
export const TransactionIcon = memo<TransactionIconProps>(({ transaction, size = 'md' }) => {
  const kind = transactionKind(transaction);
  const s = SIZES[size];
  const tone =
    kind === 'transfer'
      ? 'bg-info/10 text-info'
      : isInflow(kind)
        ? 'bg-success/10 text-success'
        : 'bg-destructive/10 text-destructive';

  const AiIcon = getCategoryIcon(transaction.aiIconKey ?? null);
  const Arrow =
    kind === 'transfer' ? ArrowLeftRight : isInflow(kind) ? ArrowUpRight : ArrowDownRight;
  const icon = AiIcon ? (
    <AiIcon className={s.icon} />
  ) : transaction.category?.icon ? (
    <DynamicIcon name={transaction.category.icon} fallback="Tag" className={s.icon} />
  ) : (
    <Arrow className={s.icon} />
  );

  return (
    <BrandLogo
      // A transfer is between the user's own accounts, never a merchant.
      logo={kind === 'transfer' ? null : getMerchantLogo(transaction.merchantName)}
      className={s.logo}
      fallback={
        <div className={`${s.tile} ${tone} shrink-0 flex items-center justify-center rounded-lg`}>
          {icon}
        </div>
      }
    />
  );
});

TransactionIcon.displayName = 'TransactionIcon';
