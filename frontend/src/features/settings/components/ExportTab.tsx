import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Mail, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { exportApi } from '@services/api';
import { useAuthStore } from '@stores/authStore';
import { Button, LoadingSpinner, Switch, cn } from '@/design-system';
import { Tabs } from '@components/tabs';
import { SettingsSection, SettingRow } from './SettingsSection';
import type { ExportFormat, ExportEntity } from '@/types/common.types';

interface ExportConfig {
  entities: ExportEntity[];
  format: ExportFormat;
  includeFilters: boolean;
}

const entityLabels: Record<ExportEntity, string> = {
  transactions: 'Transactions',
  accounts: 'Accounts',
  budgets: 'Budgets',
  analytics: 'Analytics & Reports',
  groups: 'Groups',
  tags: 'Tags',
  categories: 'Categories',
};

const FORMAT_TABS = [
  { id: 'csv', label: 'CSV' },
  { id: 'excel', label: 'Excel' },
  { id: 'pdf', label: 'PDF' },
];

export default function ExportTab() {
  const { user } = useAuthStore();
  const [config, setConfig] = useState<ExportConfig>({
    entities: [],
    format: 'csv',
    includeFilters: false,
  });

  // Mutation for email export
  const exportMutation = useMutation({
    mutationFn: async (exportConfig: ExportConfig) => {
      // Call backend API to generate export and send via email
      const response = await exportApi.requestEmailExport({
        entities: exportConfig.entities,
        format: exportConfig.format,
        includeFilters: exportConfig.includeFilters,
      });
      return response;
    },
    onSuccess: () => {
      toast.success(
        `Export request submitted! Check your email (${user?.email}) in a few minutes.`,
        {
          duration: 5000,
        },
      );
      // Reset selection
      setConfig({
        entities: [],
        format: 'csv',
        includeFilters: false,
      });
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Failed to request export');
    },
  });

  const toggleEntity = (entity: ExportEntity) => {
    setConfig((prev) => ({
      ...prev,
      entities: prev.entities.includes(entity)
        ? prev.entities.filter((e) => e !== entity)
        : [...prev.entities, entity],
    }));
  };

  const handleExport = () => {
    if (config.entities.length === 0) {
      toast.error('Please select at least one data type to export');
      return;
    }
    exportMutation.mutate(config);
  };

  return (
    <SettingsSection
      title="Export to email"
      description={
        <>
          The file is emailed to <strong className="text-foreground">{user?.email}</strong>. Large
          exports can take a few minutes.
        </>
      }
    >
      <SettingRow label="Data" hint="Pick one or more.">
        <div className="flex flex-wrap gap-1.5 sm:max-w-md sm:justify-end">
          {(Object.keys(entityLabels) as ExportEntity[]).map((entity) => {
            const isSelected = config.entities.includes(entity);
            return (
              <button
                key={entity}
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggleEntity(entity)}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isSelected
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground',
                )}
              >
                {isSelected && <Check className="h-3 w-3" />}
                {entityLabels[entity]}
              </button>
            );
          })}
        </div>
      </SettingRow>

      <SettingRow label="Format">
        <Tabs
          variant="pills"
          tabs={FORMAT_TABS}
          activeTab={config.format}
          onTabChange={(format) =>
            setConfig((prev) => ({ ...prev, format: format as ExportFormat }))
          }
        />
      </SettingRow>

      <SettingRow
        label="Only filtered data"
        hint="Use the date range, category and other filters currently applied."
      >
        <Switch
          aria-label="Only filtered data"
          checked={config.includeFilters}
          onCheckedChange={(includeFilters) => setConfig((prev) => ({ ...prev, includeFilters }))}
        />
      </SettingRow>

      <div className="flex justify-end border-t border-border py-3">
        <Button
          onClick={handleExport}
          disabled={exportMutation.isPending || config.entities.length === 0}
          size="sm"
        >
          {exportMutation.isPending ? (
            <LoadingSpinner size="sm" tone="current" />
          ) : (
            <Mail className="h-4 w-4" />
          )}
          {exportMutation.isPending ? 'Sending…' : 'Send export'}
        </Button>
      </div>
    </SettingsSection>
  );
}
