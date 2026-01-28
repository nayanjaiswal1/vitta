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
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
        <p className="text-sm text-amber-700">
          System settings affect all users. Use with caution.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-900">Global Settings</h3>

          <label className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg hover:border-gray-300 cursor-pointer">
            <span className="text-sm text-gray-700">Enable New User Registrations</span>
            <input
              type="checkbox"
              checked={settings.enableNewUserRegistrations}
              onChange={(e) =>
                onSettingsChange({
                  ...settings,
                  enableNewUserRegistrations: e.target.checked,
                })
              }
              className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
            />
          </label>

          <label className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg hover:border-gray-300 cursor-pointer">
            <span className="text-sm text-gray-700">Allow Free Trial</span>
            <input
              type="checkbox"
              checked={settings.allowFreeTrial}
              onChange={(e) =>
                onSettingsChange({
                  ...settings,
                  allowFreeTrial: e.target.checked,
                })
              }
              className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
            />
          </label>

          <label className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg hover:border-gray-300 cursor-pointer">
            <span className="text-sm text-gray-700">Enable Email Notifications</span>
            <input
              type="checkbox"
              checked={settings.enableEmailNotifications}
              onChange={(e) =>
                onSettingsChange({
                  ...settings,
                  enableEmailNotifications: e.target.checked,
                })
              }
              className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
            />
          </label>

          <label className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg hover:border-gray-300 cursor-pointer">
            <span className="text-sm text-gray-700">Maintenance Mode</span>
            <input
              type="checkbox"
              checked={settings.maintenanceMode}
              onChange={(e) =>
                onSettingsChange({
                  ...settings,
                  maintenanceMode: e.target.checked,
                })
              }
              className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
            />
          </label>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-900">Default Limits</h3>

          <div className="bg-white border border-gray-200 rounded-lg p-3">
            <label className="block text-xs font-medium text-gray-700 mb-1.5">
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
              className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-3">
            <label className="block text-xs font-medium text-gray-700 mb-1.5">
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
              className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-3">
            <label className="block text-xs font-medium text-gray-700 mb-1.5">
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
              className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      <button
        onClick={onSave}
        disabled={saving}
        className="px-4 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
      >
        {saving ? 'Saving...' : 'Save Settings'}
      </button>
    </div>
  );
};
