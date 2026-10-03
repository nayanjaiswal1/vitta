import { ArrowRight } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import { Button } from '@/components/ui/button';

interface Budget {
  id: string;
  name: string;
  amount: number;
  spent: number;
  category: string;
}

interface Props {
  budgets: Budget[];
  onViewAll: () => void;
}

// Bars run 0–120% of the budget, so the limit sits at 100/120 of the track.
const SCALE_MAX = 120;
const LIMIT_LEFT = `${(100 / SCALE_MAX) * 100}%`;

const STATUS = {
  over: { label: 'Over budget', bar: 'bg-destructive/60', text: 'text-destructive' },
  watch: { label: 'Watch', bar: 'bg-warning', text: 'text-warning' },
  ok: { label: 'On track', bar: 'bg-primary', text: 'text-muted-foreground' },
} as const;

export function BudgetProgressWidget({ budgets, onViewAll }: Props) {
  const { symbol } = useCurrency();
  const money = (n: number) => `${symbol()}${Math.round(Math.abs(n)).toLocaleString('en-IN')}`;

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const pacePct = (now.getDate() / daysInMonth) * 100;

  const rows = budgets.map((b) => {
    const amount = Number(b.amount) || 0;
    const spent = Number(b.spent) || 0;
    const pct = (spent / (amount || 1)) * 100;
    const status = pct > 100 ? 'over' : pct > pacePct ? 'watch' : 'ok';
    return { ...b, amount, spent, pct, status } as const;
  });

  const totalAmount = rows.reduce((s, r) => s + r.amount, 0);
  const totalLeft = totalAmount - rows.reduce((s, r) => s + r.spent, 0);
  const attention = rows.filter((r) => r.status !== 'ok').length;
  const daysLeft = daysInMonth - now.getDate() + 1;

  return (
    <div className="flex flex-col h-full bg-card p-4">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-foreground">Budget Overview</h3>
        {rows.length > 0 && (
          <>
            <p className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">
              {money(totalLeft)} {totalLeft < 0 ? 'over' : 'left'}{' '}
              <span className="text-xs font-medium text-muted-foreground">
                of {money(totalAmount)}
              </span>
            </p>
            <p className="mt-0.5 text-xs font-medium text-muted-foreground">
              {attention > 0 && `${attention} need${attention === 1 ? 's' : ''} attention`}
              {attention > 0 && totalLeft > 0 && ' · '}
              {totalLeft > 0 && `~${money(totalLeft / daysLeft)}/day safe to spend`}
            </p>
          </>
        )}
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
        {rows.map((r) => {
          const s = STATUS[r.status];
          const left = r.amount - r.spent;
          return (
            <div key={r.id}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-foreground">{r.name}</span>
                <span
                  className={`text-sm font-bold ${r.status === 'over' ? s.text : 'text-foreground'}`}
                >
                  {money(left)} {left < 0 ? 'over' : 'left'}
                </span>
              </div>
              <div className="relative my-1.5 h-3.5">
                <div className="absolute inset-x-0 top-1/2 h-2.5 -translate-y-1/2 rounded bg-muted" />
                <div
                  className={`absolute left-0 top-1/2 h-2.5 -translate-y-1/2 rounded ${s.bar}`}
                  style={{ width: `${(Math.min(r.pct, 100) / SCALE_MAX) * 100}%` }}
                />
                {r.pct > 100 && (
                  <div
                    className="absolute top-1/2 h-2.5 -translate-y-1/2 rounded-r bg-destructive"
                    style={{
                      left: LIMIT_LEFT,
                      width: `${(Math.min(r.pct - 100, SCALE_MAX - 100) / SCALE_MAX) * 100}%`,
                    }}
                  />
                )}
                <div
                  className="absolute inset-y-0 border-l-2 border-dashed border-muted-foreground"
                  style={{ left: LIMIT_LEFT }}
                />
                <div
                  className="absolute inset-y-0 w-0.5 bg-foreground"
                  style={{ left: `${(pacePct / SCALE_MAX) * 100}%` }}
                />
              </div>
              <div className="flex justify-between text-xs">
                <span className={`font-semibold ${s.text}`}>{s.label}</span>
                <span className="text-muted-foreground">
                  {money(r.spent)} of {money(r.amount)}
                </span>
              </div>
            </div>
          );
        })}

        {rows.length === 0 && (
          <div className="flex-1 flex items-center justify-center text-center p-4">
            <p className="text-xs text-muted-foreground">No active budgets</p>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-0.5 bg-foreground" />
          Even pace today
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 border-l-2 border-dashed border-muted-foreground" />
          Budget limit
        </span>
      </div>

      <Button
        variant="ghost"
        size="sm"
        onClick={onViewAll}
        className="mt-2 w-full flex items-center justify-center gap-1.5 text-xs text-primary hover:text-primary/80 font-medium py-1.5 rounded-md hover:bg-primary/5 transition-colors"
      >
        Manage Budgets
        <ArrowRight className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
