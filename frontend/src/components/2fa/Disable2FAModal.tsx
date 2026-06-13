import { useState, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import Modal from '@components/ui/Modal';
import TwoFactorInput from './TwoFactorInput';
import { authApi } from '@services/api';
import { AlertTriangle, AlertCircle } from 'lucide-react';
import { Button } from '@components/ui/button';

interface Disable2FAModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function Disable2FAModal({ isOpen, onClose, onSuccess }: Disable2FAModalProps) {
  const [code, setCode] = useState('');

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setCode('');
    }
  }, [isOpen]);

  const disableMutation = useMutation({
    mutationFn: (code: string) => authApi.disable2FA(code),
    onSuccess: () => {
      onSuccess();
      onClose();
    },
  });

  const handleDisable = () => {
    if (code.length === 6) {
      disableMutation.mutate(code);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Disable Two-Factor Authentication" size="md">
      <div className="space-y-6">
        {/* Warning Message */}
        <div className="rounded-md bg-warning/10 p-4">
          <div className="flex">
            <AlertTriangle className="h-5 w-5 text-warning" />
            <div className="ml-3">
              <h3 className="text-sm font-medium text-warning">Warning</h3>
              <p className="mt-1 text-sm text-warning">
                Disabling two-factor authentication will make your account less secure. You will
                only need your password to log in.
              </p>
            </div>
          </div>
        </div>

        <div className="text-sm text-muted-foreground">
          <p>
            To confirm you want to disable two-factor authentication, please enter the 6-digit code
            from your authenticator app:
          </p>
        </div>

        {/* Verification Code Input */}
        <div>
          <TwoFactorInput
            value={code}
            onChange={setCode}
            onComplete={handleDisable}
            disabled={disableMutation.isPending}
          />
        </div>

        {/* Error Message */}
        {disableMutation.error && (
          <div className="rounded-md bg-destructive/10 p-4">
            <div className="flex">
              <AlertCircle className="h-5 w-5 text-destructive" />
              <div className="ml-3">
                <p className="text-sm text-destructive">
                  Invalid verification code. Please try again.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4">
          <Button
            onClick={onClose}
            disabled={disableMutation.isPending}
            variant="outline"
            size="sm"
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={handleDisable}
            disabled={code.length !== 6 || disableMutation.isPending}
            variant="destructive"
            size="sm"
            className="flex-1"
          >
            {disableMutation.isPending ? 'Disabling...' : 'Disable 2FA'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
