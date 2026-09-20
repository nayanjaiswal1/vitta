import { Edit, Trash2, Clock, CheckCircle } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import type { CurrencyCode } from '@/utils/currency';
import { Card, Badge, Button } from '@/design-system';

interface AccountGridCardProps {
  account: any;
  index: number;
  onEdit: (account: any) => void;
  onDelete: (id: string, name: string) => void;
  onReconcile: (account: any) => void;
  getAccountIcon: (type: string) => any;
}

export function AccountGridCard({
  account,
  index: _index,
  onEdit,
  onDelete,
  onReconcile,
  getAccountIcon,
}: AccountGridCardProps) {
  const { formatLocale } = useCurrency();
  const Icon = getAccountIcon(account.type);

  const getReconciliationBadge = (status: string, lastReconciledAt?: string) => {
    if (status === 'in_progress') {
      return (
        <Badge variant="warning" className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          Pending
        </Badge>
      );
    }
    if (status === 'reconciled' && lastReconciledAt) {
      return (
        <Badge variant="success" className="flex items-center gap-1">
          <CheckCircle className="w-3 h-3" />
          Done
        </Badge>
      );
    }
    return null;
  };

  return (
    <Card
      variant="elevated"
      interactive
      onClick={() => onEdit(account)}
      className="group w-full aspect-[1.586/1] overflow-hidden relative"
    >
      {/* Decorative Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-accent/5 to-muted/5" />

      {/* Content */}
      <div className="relative h-full p-6 flex flex-col justify-between z-10">
        {/* Top Row: Type & Icon */}
        <div className="flex justify-between items-start">
          <span className="text-sm font-medium tracking-wider uppercase text-muted-foreground">
            {account.type}
          </span>
          <div className="flex gap-2">
            {/* Action Buttons (dimmed until hover/focus) */}
            <div className="flex gap-1 group-reveal">
              <Button
                size="icon"
                variant="ghost"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(account);
                }}
                className="h-8 w-8"
              >
                <Edit className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="icon"
                variant="destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(account.id, account.name);
                }}
                className="h-8 w-8"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
            <Icon className="h-6 w-6 text-primary" />
          </div>
        </div>

        {/* Middle: Chip & Balance */}
        <div className="flex flex-col gap-4">
          {/* EMV Chip Simulation */}
          <div className="w-10 h-8 rounded-md bg-warning shadow-card border border-warning/50 flex items-center justify-center overflow-hidden relative">
            <div className="absolute inset-0 border-[0.5px] border-foreground/10 rounded-md" />
            <div className="w-full h-[1px] bg-foreground/10 absolute top-1/2 -translate-y-1/2" />
            <div className="h-full w-[1px] bg-foreground/10 absolute left-1/2 -translate-x-1/2" />
          </div>

          {/* Balance (Prominent) */}
          <div>
            <p className="text-3xl font-bold tracking-tight text-foreground">
              {formatLocale(account.balance, account.currency as CurrencyCode | undefined)}
            </p>
          </div>
        </div>

        {/* Bottom Row: Details */}
        <div className="flex justify-between items-end">
          <div className="flex flex-col gap-0.5">
            <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
              {account.name}
            </p>
            <p className="font-mono text-sm tracking-widest text-foreground flex items-center gap-2">
              <span>••••</span>
              <span>••••</span>
              <span>••••</span>
              <span>{account.id.slice(-4) || '0000'}</span>
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            {/* Reconcile Badge */}
            {getReconciliationBadge(account.reconciliationStatus, account.lastReconciledAt)}

            {/* Reconcile Button */}
            <Button
              size="sm"
              variant="secondary"
              onClick={(e) => {
                e.stopPropagation();
                onReconcile(account);
              }}
              className="group-reveal transition-all duration-300 transform translate-y-2 group-hover:translate-y-0 group-focus-within:translate-y-0"
            >
              Reconcile
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
