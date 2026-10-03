import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@stores/authStore';
import Enable2FAModal from '@components/2fa/Enable2FAModal';
import Disable2FAModal from '@components/2fa/Disable2FAModal';
import { Badge, Button } from '@/design-system';
import { SettingsSection } from './SettingsSection';
import SessionsTab from './SessionsTab';

export default function SecurityTab() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);

  const [showEnableModal, setShowEnableModal] = useState(false);
  const [showDisableModal, setShowDisableModal] = useState(false);

  const is2FAEnabled = user?.twoFactorEnabled || false;

  const set2FA = (twoFactorEnabled: boolean) => {
    if (user) setUser({ ...user, twoFactorEnabled });
    queryClient.invalidateQueries({ queryKey: ['user'] });
  };

  return (
    <div className="space-y-4">
      <SettingsSection
        title="Two-factor authentication"
        description="Ask for a code from an authenticator app (Google Authenticator, Authy, Microsoft Authenticator) when signing in."
        action={
          <>
            <Badge variant={is2FAEnabled ? 'success' : 'muted'}>
              {is2FAEnabled ? 'On' : 'Off'}
            </Badge>
            {is2FAEnabled ? (
              <Button
                onClick={() => setShowDisableModal(true)}
                variant="outline"
                size="sm"
                className="border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                Disable
              </Button>
            ) : (
              <Button onClick={() => setShowEnableModal(true)} size="sm">
                Enable
              </Button>
            )}
          </>
        }
      />

      <SessionsTab />

      <Enable2FAModal
        isOpen={showEnableModal}
        onClose={() => setShowEnableModal(false)}
        onSuccess={() => set2FA(true)}
      />
      <Disable2FAModal
        isOpen={showDisableModal}
        onClose={() => setShowDisableModal(false)}
        onSuccess={() => set2FA(false)}
      />
    </div>
  );
}
