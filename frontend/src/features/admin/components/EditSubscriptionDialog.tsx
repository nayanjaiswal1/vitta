import { SubscriptionTier, FeatureFlag } from '@/config/subscription-config';
import { AdminUser as User } from '../types';

interface EditSubscriptionDialogProps {
  isOpen: boolean;
  user: User | null;
  tier: SubscriptionTier;
  featureOverrides: Record<string, boolean>;
  onTierChange: (tier: SubscriptionTier) => void;
  onFeatureOverridesChange: (overrides: Record<string, boolean>) => void;
  onClose: () => void;
  onSave: () => void;
  saving: boolean;
}

export const EditSubscriptionDialog = ({
  isOpen,
  user,
  tier,
  featureOverrides,
  onTierChange,
  onFeatureOverridesChange,
  onClose,
  onSave,
  saving,
}: EditSubscriptionDialogProps) => {
  if (!isOpen || !user) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-lg shadow-xl max-w-2xl w-full p-5 max-h-[90vh] overflow-y-auto">
        <h2 className="text-lg font-semibold text-foreground mb-3">Edit Subscription</h2>
        <p className="text-sm text-muted-foreground mb-4">
          {user.firstName} {user.lastName} ({user.email})
        </p>

        <div className="mb-5">
          <label className="block text-sm font-medium text-foreground mb-1.5">Tier</label>
          <select
            value={tier}
            onChange={(e) => onTierChange(e.target.value as SubscriptionTier)}
            className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {Object.values(SubscriptionTier).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-5">
          <h3 className="text-sm font-semibold text-foreground mb-2">Feature Overrides</h3>
          <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 mb-3">
            <p className="text-xs text-primary">Enable specific features regardless of tier.</p>
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {Object.values(FeatureFlag)
              .slice(0, 10)
              .map((flag) => (
                <label
                  key={flag}
                  className="flex items-center justify-between p-2.5 bg-muted rounded-lg hover:bg-muted/10 cursor-pointer"
                >
                  <span className="text-sm text-foreground">{flag.replace(/_/g, ' ')}</span>
                  <input
                    type="checkbox"
                    checked={featureOverrides[flag] || false}
                    onChange={(e) =>
                      onFeatureOverridesChange({
                        ...featureOverrides,
                        [flag]: e.target.checked,
                      })
                    }
                    className="w-4 h-4 text-primary rounded focus:ring-2 focus:ring-primary"
                  />
                </label>
              ))}
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={onClose}
            disabled={saving}
            className="flex-1 px-4 py-2 text-sm font-medium bg-white border border-border text-foreground rounded-lg hover:bg-muted disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onSave}
            disabled={saving}
            className="flex-1 px-4 py-2 text-sm font-medium bg-primary/10 hover:bg-primary/10 text-white rounded-lg disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
};
