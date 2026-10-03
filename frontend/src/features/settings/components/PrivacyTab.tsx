import { useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { gdprApi } from '@/services/api';
import toast from 'react-hot-toast';
import DeleteAccountModal from './DeleteAccountModal';
import { Button } from '@/design-system';
import ExportTab from './ExportTab';
import { SettingsSection } from './SettingsSection';

export default function PrivacyTab() {
  const [isExporting, setIsExporting] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [lastExportTime, setLastExportTime] = useState<Date | null>(null);

  const handleExportData = async () => {
    setIsExporting(true);

    try {
      const data = await gdprApi.exportData();

      // Create a blob from the data
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      });

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `fms-data-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      setLastExportTime(new Date());
      toast.success('Data exported successfully');
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Failed to export data';

      // Check if rate limited
      if (error.response?.status === 429) {
        toast.error('Rate limit exceeded. Please try again in an hour.');
      } else {
        toast.error(errorMessage);
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <ExportTab />

      <SettingsSection
        title="Full backup"
        description={
          lastExportTime
            ? `Everything in one JSON file. Last downloaded ${lastExportTime.toLocaleString()}.`
            : 'Everything in one JSON file — profile, transactions, accounts, budgets, investments. Once per hour.'
        }
        action={
          <Button onClick={handleExportData} disabled={isExporting} variant="outline" size="sm">
            <Download className="h-4 w-4" />
            {isExporting ? 'Preparing…' : 'Download JSON'}
          </Button>
        }
      />

      <SettingsSection
        tone="danger"
        title="Delete account"
        description="Permanently removes your account, transactions, accounts, budgets, investments, groups, categories and tags. This can't be undone — download a backup first."
        action={
          <Button onClick={() => setIsDeleteModalOpen(true)} variant="destructive" size="sm">
            <Trash2 className="h-4 w-4" />
            Delete account
          </Button>
        }
      />

      <DeleteAccountModal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} />
    </div>
  );
}
