import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@services/api';
import { API_CONFIG } from '@config/api.config';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { ConfigurableForm } from '@/components/form/ConfigurableForm';
import {
  resendVerificationConfig,
  ResendVerificationFormData,
} from '@/form-config/resendVerification.config';
import { Button } from '@/design-system';
import { AuthLayout } from '../components/AuthLayout';
import { BackToLogin } from '../components/BackToLogin';

export function ResendVerificationPage() {
  const navigate = useNavigate();
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (data: ResendVerificationFormData) => {
    try {
      setError(null);
      await api.post(API_CONFIG.endpoints.auth.resendVerification, { email: data.email });
      setIsSuccess(true);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to send verification email');
    }
  };

  return (
    <AuthLayout
      visualProps={{
        title: 'One link, then you are in.',
        description: 'Verifying your email activates your account.',
      }}
      title={isSuccess ? 'Check your email' : 'Resend verification'}
      subtitle={
        isSuccess
          ? 'Open the link in the email to activate your account'
          : "Enter your email address and we'll send you a new verification link"
      }
    >
      {isSuccess ? (
        <div className="space-y-6 animate-in fade-in slide-in-from-right duration-300">
          <div className="text-center space-y-4">
            <CheckCircle2 className="w-16 h-16 text-success mx-auto" aria-hidden="true" />
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground leading-relaxed">
                If an account with that email exists and is unverified, a verification email has
                been sent. Please check your inbox and spam folder.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <Button variant="default" onClick={() => navigate('/login')} className="w-full">
              Go to Login
            </Button>
          </div>
        </div>
      ) : (
        <>
          <ConfigurableForm
            config={resendVerificationConfig}
            onSubmit={onSubmit}
            submitLabel="Send Verification Email"
            showCancel={false}
          >
            {error && (
              <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 animate-in slide-in-from-top-1">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0" />
                  <p className="text-xs text-destructive font-medium">{error}</p>
                </div>
              </div>
            )}
          </ConfigurableForm>

          <BackToLogin />
        </>
      )}
    </AuthLayout>
  );
}
