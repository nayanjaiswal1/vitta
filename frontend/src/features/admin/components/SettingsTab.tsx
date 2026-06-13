import { Button } from '@/components/ui/button';
import { SystemSettings } from '../types';

interface SettingsTabProps {
  settings: SystemSettings;
  onSettingsChange: (settings: SystemSettings) => void;
  onSave: () => void;
  saving: boolean;
}

export const SettingsTab = ({ settings, onSettingsChange, onSave, saving }: SettingsTabProps) => {
  return (
    <div className="space-y-4">
      <div className="bg-warning/10 border border-warning/30 rounded-lg p-3">
        <p className="text-sm text-warning">
          System settings affect all users. Use with caution.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-foreground">Global Settings</h3>

          <label className="flex items-center justify-between p-3 bg-card border border-border rounded-lg hover:border-border cursor-pointer">
            <span className="text-sm text-foreground">Enable New User Registrations</span>
            <input
              type="checkbox"
              checked={settings.enableNewUserRegistrations}
              onChange={(e) =>
                onSettingsChange({
                  ...settings,
                  enableNewUserRegistrations: e.target.checked,
                })
              }
              className="w-4 h-4 text-primary rounded focus:ring-2 focus:ring-primary"
            />
          </label>

          <label className="flex items-center justify-between p-3 bg-card border border-border rounded-lg hover:border-border cursor-pointer">
            <span className="text-sm text-foreground">Allow Free Trial</span>
            <input
              type="checkbox"
              checked={settings.allowFreeTrial}
              onChange={(e) =>
                onSettingsChange({
                  ...settings,
                  allowFreeTrial: e.target.checked,
                })
              }
              className="w-4 h-4 text-primary rounded focus:ring-2 focus:ring-primary"
            />
          </label>

          <label className="flex items-center justify-between p-3 bg-card border border-border rounded-lg hover:border-border cursor-pointer">
            <span className="text-sm text-foreground">Enable Email Notifications</span>
            <input
              type="checkbox"
              checked={settings.enableEmailNotifications}
              onChange={(e) =>
                onSettingsChange({
                  ...settings,
                  enableEmailNotifications: e.target.checked,
                })
              }
              className="w-4 h-4 text-primary rounded focus:ring-2 focus:ring-primary"
            />
          </label>

          <label className="flex items-center justify-between p-3 bg-card border border-border rounded-lg hover:border-border cursor-pointer">
            <span className="text-sm text-foreground">Maintenance Mode</span>
            <input
              type="checkbox"
              checked={settings.maintenanceMode}
              onChange={(e) =>
                onSettingsChange({
                  ...settings,
                  maintenanceMode: e.target.checked,
                })
              }
              className="w-4 h-4 text-primary rounded focus:ring-2 focus:ring-primary"
            />
          </label>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-foreground">Default Limits</h3>

          <div className="bg-card border border-border rounded-lg p-3">
            <label className="block text-xs font-medium text-foreground mb-1.5">
              Free Trial Days
            </label>
            <input
              type="number"
              value={settings.freeTrialDays}
              onChange={(e) =>
                onSettingsChange({
                  ...settings,
                  freeTrialDays: parseInt(e.target.value) || 0,
                })
              }
              className="w-full px-3 py-1.5 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="bg-card border border-border rounded-lg p-3">
            <label className="block text-xs font-medium text-foreground mb-1.5">
              Max Accounts (Free)
            </label>
            <input
              type="number"
              value={settings.maxAccountsFree}
              onChange={(e) =>
                onSettingsChange({
                  ...settings,
                  maxAccountsFree: parseInt(e.target.value) || 0,
                })
              }
              className="w-full px-3 py-1.5 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="bg-card border border-border rounded-lg p-3">
            <label className="block text-xs font-medium text-foreground mb-1.5">
              Max Transactions (Free)
            </label>
            <input
              type="number"
              value={settings.maxTransactionsFree}
              onChange={(e) =>
                onSettingsChange({
                  ...settings,
                  maxTransactionsFree: parseInt(e.target.value) || 0,
                })
              }
              className="w-full px-3 py-1.5 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>
      </div>

      <Button
        variant="default"
        onClick={onSave}
        disabled={saving}
        className="bg-primary/10 hover:bg-primary"
      >
        {saving ? 'Saving...' : 'Save Settings'}
      </Button>
    </div>
  );
};
