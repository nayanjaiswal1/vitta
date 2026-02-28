import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@stores/authStore';
import { Shield, CheckCircle, XCircle, Info } from 'lucide-react';
import Enable2FAModal from '@components/2fa/Enable2FAModal';
import Disable2FAModal from '@components/2fa/Disable2FAModal';

export default function SecurityTab() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);

  const [showEnableModal, setShowEnableModal] = useState(false);
  const [showDisableModal, setShowDisableModal] = useState(false);

  const is2FAEnabled = user?.twoFactorEnabled || false;

  const handleEnable2FASuccess = () => {
    // Update user state to reflect 2FA is now enabled
    if (user) {
      setUser({ ...user, twoFactorEnabled: true });
    }
    // Invalidate any relevant queries
    queryClient.invalidateQueries({ queryKey: ['user'] });
  };

  const handleDisable2FASuccess = () => {
    // Update user state to reflect 2FA is now disabled
    if (user) {
      setUser({ ...user, twoFactorEnabled: false });
    }
    // Invalidate any relevant queries
    queryClient.invalidateQueries({ queryKey: ['user'] });
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-foreground">Security Settings</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your account security and authentication methods
        </p>
      </div>

      {/* Two-Factor Authentication */}
      <div className="rounded-lg border border-border bg-card p-4 md:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3 md:gap-4">
            <div
              className={`flex h-10 w-10 md:h-12 md:w-12 flex-shrink-0 items-center justify-center rounded-full ${is2FAEnabled ? 'bg-success/10' : 'bg-muted'}`}
            >
              <Shield
                className={`h-5 w-5 md:h-6 md:w-6 ${is2FAEnabled ? 'text-success' : 'text-muted-foreground'}`}
              />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-foreground">Two-Factor Authentication (2FA)</h4>
              <p className="mt-1 text-sm text-muted-foreground">
                Add an extra layer of security to your account by requiring a verification code from
                your authenticator app when signing in.
              </p>

              <div className="mt-3 flex items-center gap-2">
                {is2FAEnabled ? (
                  <>
                    <CheckCircle className="h-5 w-5 text-success" />
                    <span className="text-sm font-medium text-success">Enabled</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-muted-foreground" />
                    <span className="text-sm font-medium text-muted-foreground">Disabled</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end sm:flex-shrink-0">
            {is2FAEnabled ? (
              <button
                onClick={() => setShowDisableModal(true)}
                className="rounded-lg border border-destructive/50 px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
              >
                Disable 2FA
              </button>
            ) : (
              <button
                onClick={() => setShowEnableModal(true)}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Enable 2FA
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Security Information */}
      <div className="rounded-lg bg-primary/5 border border-primary/20 p-4">
        <div className="flex gap-3">
          <Info className="h-5 w-5 flex-shrink-0 text-primary" />
          <div>
            <h4 className="font-medium text-foreground">About Two-Factor Authentication</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              Two-factor authentication (2FA) significantly improves your account security by
              requiring both your password and a verification code from your phone to sign in. We
              recommend using apps like Google Authenticator, Authy, or Microsoft Authenticator.
            </p>
          </div>
        </div>
      </div>

      {/* Security Best Practices */}
      <div className="rounded-lg bg-card border border-border p-6 shadow">
        <h4 className="font-semibold text-foreground">Security Best Practices</h4>
        <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
          <li className="flex items-start gap-2">
            <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
            <span>Enable two-factor authentication for enhanced security</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
            <span>Use a strong, unique password for your account</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
            <span>Keep your authenticator app backed up and secure</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
            <span>Store backup codes in a safe location</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
            <span>Never share your verification codes with anyone</span>
          </li>
        </ul>
      </div>

      {/* Modals */}
      <Enable2FAModal
        isOpen={showEnableModal}
        onClose={() => setShowEnableModal(false)}
        onSuccess={handleEnable2FASuccess}
      />
      <Disable2FAModal
        isOpen={showDisableModal}
        onClose={() => setShowDisableModal(false)}
        onSuccess={handleDisable2FASuccess}
      />
    </div>
  );
}
