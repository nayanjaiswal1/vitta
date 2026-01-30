import { ArrowRight } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import { Card } from '@/design-system/components/Card/Card';

interface NetWorthData {
  netWorth: number;
}

interface NetWorthBannerProps {
  data: NetWorthData | null | undefined;
  onClick: () => void;
}

export function NetWorthBanner({ data, onClick }: NetWorthBannerProps) {
  const { symbol } = useCurrency();
  if (!data) return null;

  return (
    <Card
      variant="elevated"
      interactive
      onClick={onClick}
      className="p-6 bg-gradient-to-r from-primary to-primary-active text-primary-foreground"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm opacity-90">Net Worth</p>
          <p className="mt-2 text-4xl font-bold">
            {symbol()}
            {data.netWorth.toFixed(2)}
          </p>
        </div>
        <ArrowRight className="h-6 w-6 opacity-75" />
      </div>
    </Card>
  );
}
