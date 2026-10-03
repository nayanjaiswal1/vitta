import { Tabs } from '@components/tabs';
import { ErrorBoundary } from '@/components/error-boundary';
import { BarChart3, BookOpen, Lightbulb, FileText, Download, Database } from 'lucide-react';
import { useUrlParams } from '@hooks/useUrlParams';
import { useUrlTab } from '@hooks/useUrlTab';
import { format, startOfMonth, endOfMonth } from 'date-fns';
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
import LedgerPage from '@features/ledger/pages/LedgerPage';
import DataQualityPage from '@features/data-quality/pages/DataQualityPage';

const TABS = ['analytics', 'insights', 'reports', 'ledger', 'data-quality'] as const;
type AnalyticsTab = (typeof TABS)[number];

export default function CombinedAnalyticsPage() {
  const { getParam } = useUrlParams();
  const [activeTab, handleTabChange] = useUrlTab(TABS);

  const startDate = getParam('startDate') || format(startOfMonth(new Date()), 'yyyy-MM-dd');
  const endDate = getParam('endDate') || format(endOfMonth(new Date()), 'yyyy-MM-dd');

  const tabs = [
    {
      id: 'analytics' as AnalyticsTab,
      label: 'Analytics',
      icon: <BarChart3 className="h-5 w-5" />,
    },
    {
      id: 'insights' as AnalyticsTab,
      label: 'Insights',
      icon: <Lightbulb className="h-5 w-5" />,
    },
    {
      id: 'reports' as AnalyticsTab,
      label: 'Reports',
      icon: <FileText className="h-5 w-5" />,
    },
    {
      id: 'ledger' as AnalyticsTab,
      label: 'Ledger',
      icon: <BookOpen className="h-5 w-5" />,
    },
    {
      id: 'data-quality' as AnalyticsTab,
      label: 'Data Quality',
      icon: <Database className="h-5 w-5" />,
    },
  ];

  const handleExport = async (format: ExportFormat) => {
    try {
      const exportFilters = { startDate, endDate, includeCharts: format === 'pdf' };

      const response =
        format === 'csv'
          ? await exportApi.exportAnalyticsCSV(exportFilters)
          : await exportApi.exportAnalyticsPDF(exportFilters);

      if (response) {
        const blob = new Blob([response as any], {
          type: format === 'csv' ? 'text/csv' : 'application/pdf',
        });

        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `analytics_${new Date().toISOString().split('T')[0]}.${format}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        toast.success(`Analytics exported as ${format.toUpperCase()} successfully!`);
      }
    } catch (error: any) {
      console.error('Export error:', error);
      toast.error(error.message || 'Failed to export analytics');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between rounded-xl border border-border bg-card p-3 shadow-card">
        <Tabs
          tabs={tabs}
          activeTab={activeTab}
          onTabChange={handleTabChange}
          variant="underline"
          className="!border-b-0"
        />

        {activeTab === 'analytics' && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <Download className="h-4 w-4" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleExport('pdf')}>Export PDF</DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport('csv')}>Export CSV</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* Tab Content */}
      <ErrorBoundary level="component">
        {activeTab === 'analytics' && <AnalyticsPage />}
        {activeTab === 'insights' && <InsightsDashboardPage />}
        {activeTab === 'reports' && <ReportsPage />}
        {activeTab === 'ledger' && <LedgerPage />}
        {activeTab === 'data-quality' && <DataQualityPage />}
      </ErrorBoundary>
    </div>
  );
}
