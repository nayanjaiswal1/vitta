import { Tabs } from '@components/tabs';
import { ErrorBoundary } from '@/components/error-boundary';
import { BarChart3, Lightbulb, FileText, Download } from 'lucide-react';
import { useUrlParams } from '@hooks/useUrlParams';
import { useUrlTab } from '@hooks/useUrlTab';
import { exportApi } from '@services/api';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import type { ExportFormat } from '@/types/common.types';
import AnalyticsPage from './AnalyticsPage';
import InsightsDashboardPage from '@features/insights/pages/InsightsDashboardPage';
import ReportsPage from '@features/reports/pages/ReportsPage';
import { DATE_PRESETS, getDateRangeFromPreset, type DatePreset } from '../config/analytics.config';

const SHOW_LAST_MONTH_UNTIL_DAY = 5;
const TABS = ['overview', 'insights', 'reports'] as const;

const tabs = [
  { id: 'overview', label: 'Overview', icon: <BarChart3 className="h-4 w-4" /> },
  { id: 'insights', label: 'Insights', icon: <Lightbulb className="h-4 w-4" /> },
  { id: 'reports', label: 'Reports', icon: <FileText className="h-4 w-4" /> },
];

const dateInput =
  'h-8 rounded-md border border-input bg-background px-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/20';

export default function CombinedAnalyticsPage() {
  const { getParam, setParams } = useUrlParams();
  const [activeTab, handleTabChange] = useUrlTab(TABS);

  // Early in a month there's little to show yet, so open on last month (as Salary Flow does).
  const defaultPreset: DatePreset =
    new Date().getDate() <= SHOW_LAST_MONTH_UNTIL_DAY ? 'lastMonth' : 'thisMonth';
  const defaults = getDateRangeFromPreset(defaultPreset);
  const range = (getParam('range') as DatePreset) || defaultPreset;
  const startDate = getParam('startDate') || defaults.start;
  const endDate = getParam('endDate') || defaults.end;

  const setPreset = (preset: DatePreset) => {
    const { start, end } = getDateRangeFromPreset(preset);
    setParams({ range: preset, startDate: start, endDate: end });
  };

  const handleExport = async (fmt: ExportFormat) => {
    try {
      const filters = { startDate, endDate, includeCharts: fmt === 'pdf' };
      const response =
        fmt === 'csv'
          ? await exportApi.exportAnalyticsCSV(filters)
          : await exportApi.exportAnalyticsPDF(filters);
      const url = URL.createObjectURL(
        new Blob([response as any], { type: fmt === 'csv' ? 'text/csv' : 'application/pdf' }),
      );
      const a = document.createElement('a');
      a.href = url;
      a.download = `analytics_${startDate}_${endDate}.${fmt}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error: any) {
      toast.error(error.message || 'Failed to export analytics');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border">
        <Tabs
          tabs={tabs}
          activeTab={activeTab}
          onTabChange={handleTabChange}
          variant="underline"
          className="!border-b-0"
        />

        {activeTab === 'overview' && (
          <div className="ml-auto flex flex-wrap items-center gap-2 pb-2">
            <select
              value={range}
              onChange={(e) => setPreset(e.target.value as DatePreset)}
              className={dateInput}
              aria-label="Period"
            >
              {DATE_PRESETS.map((p) => (
                <option key={p.value} value={p.value} hidden={p.value === 'custom'}>
                  {p.label}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={startDate}
              max={endDate}
              onChange={(e) => setParams({ range: 'custom', startDate: e.target.value })}
              className={dateInput}
              aria-label="From"
            />
            <span className="text-sm text-muted-foreground">–</span>
            <input
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => setParams({ range: 'custom', endDate: e.target.value })}
              className={dateInput}
              aria-label="To"
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" aria-label="Export">
                  <Download className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => handleExport('pdf')}>Export PDF</DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport('csv')}>Export CSV</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>

      <ErrorBoundary level="component">
        {activeTab === 'overview' && (
          <AnalyticsPage startDate={startDate} endDate={endDate} onPreset={setPreset} />
        )}
        {activeTab === 'insights' && <InsightsDashboardPage />}
        {activeTab === 'reports' && <ReportsPage />}
      </ErrorBoundary>
    </div>
  );
}
