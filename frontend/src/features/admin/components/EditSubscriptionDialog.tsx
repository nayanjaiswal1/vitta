import Modal from '@/components/ui/Modal';
import { Button, selectClassName } from '@/design-system';
import { SubscriptionTier, FeatureFlag } from '@/types/settings.types';
import type { AdminUser as User } from '@/types/auth.types';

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
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Subscription"
      size="2xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={onSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </>
      }
    >
      <div className="pt-4">
        <p className="text-sm text-muted-foreground mb-4">
          {user.firstName} {user.lastName} ({user.email})
        </p>

        <div className="mb-5">
          <label className="block text-sm font-medium text-foreground mb-1.5">Tier</label>
          <select
            aria-label="Tier"
            value={tier}
            onChange={(e) => onTierChange(e.target.value as SubscriptionTier)}
            className={selectClassName({ className: 'w-full' })}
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
      </div>
    </Modal>
  );
};
