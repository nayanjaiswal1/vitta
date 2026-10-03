import { AccountType } from '@/types/entities';
import { Badge, type BadgeProps } from '@/design-system';

// Theme-token tints so the label reads in light and dark. Red stays for errors, so cards get amber.
const TYPE_VARIANT: Record<string, BadgeProps['variant']> = {
  bank: 'info',
  checking: 'info',
  savings: 'info',
  card: 'warning',
  credit_card: 'warning',
  investment: 'success',
  wallet: 'secondary',
};

export function AccountBadge({ type }: { type: AccountType }) {
  return (
    <Badge
      variant={TYPE_VARIANT[type.toLowerCase()] ?? 'muted'}
      className="text-[10px] font-semibold uppercase tracking-wide"
    >
      {type.replace(/_/g, ' ')}
    </Badge>
  );
}
