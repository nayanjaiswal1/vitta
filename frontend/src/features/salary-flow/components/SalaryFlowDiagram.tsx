import type { SalaryFlowData } from '@shared/types/salary-flow';
import { Card } from '@/components/ui/card';
import { SalaryCreditCard } from './flow/SalaryCreditCard';
import { TransfersColumn } from './flow/TransfersColumn';
import { UsedForColumn } from './flow/UsedForColumn';
import { CategoryList } from './flow/CategoryList';
import { RemainingColumn } from './flow/RemainingColumn';

/**
 * Salary → transfers → used for → categories → remaining. One column on phones, two on
 * tablets, three on laptops and the full left-to-right flow from 2xl.
 */
export function SalaryFlowDiagram({ data }: { data: SalaryFlowData }) {
  return (
    <Card className="min-w-0 p-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)]">
        <SalaryCreditCard data={data} />
        <TransfersColumn data={data} />
        <UsedForColumn data={data} />
        <CategoryList data={data} className="lg:col-span-2 2xl:col-span-1" />
        <RemainingColumn data={data} className="sm:col-span-2 lg:col-span-1" />
      </div>
    </Card>
  );
}
