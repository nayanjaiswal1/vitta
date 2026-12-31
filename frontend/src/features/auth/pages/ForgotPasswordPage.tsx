import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '@services/api';
import { ConfigurableForm } from '@components/form/ConfigurableForm';
import { forgotPasswordFormConfig, ForgotPasswordFormData } from '../config/authFormConfigs';
import { AlertCircle, CheckCircle } from 'lucide-react';
import { Button } from '@/design-system';
import { AuthLayout } from '../components/AuthLayout';
import { BackToLogin } from '../components/BackToLogin';

export default function ForgotPasswordPage() {
  const [isSubmitted, setIsSubmitted] = useState(false);

  const resetRequestMutation = useMutation({
    mutationFn: (email: string) => authApi.requestPasswordReset(email),
    onSuccess: () => {
      setIsSubmitted(true);
    },
  });

  const handleSubmit = async (data: ForgotPasswordFormData) => {
    await resetRequestMutation.mutateAsync(data.email);
  };

  return (
    <AuthLayout
      visualProps={{
        title: 'Back to your accounts in a minute.',
        description:
          'Reset links are sent by email. Your transactions and budgets stay as they are.',
      }}
      title={isSubmitted ? 'Check your email' : 'Reset password'}
      subtitle={
        isSubmitted
          ? 'The reset link opens a page where you choose a new password'
          : 'Enter your email address and we will send you a reset link'
      }
    >
      {!isSubmitted ? (
        <div className="space-y-6">
          <ConfigurableForm
            config={forgotPasswordFormConfig}
            onSubmit={handleSubmit}
            isLoading={resetRequestMutation.isPending}
            submitLabel="Send Reset Link"
          >
            {resetRequestMutation.error && (
              <div className="rounded-md bg-destructive/10 border border-destructive/20 p-3 mb-4 animate-in slide-in-from-top-1">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0" />
                  <p className="text-xs text-destructive font-medium">
                    Failed to send reset link. Please try again.
                  </p>
                </div>
              </div>
            )}

            <BackToLogin />
          </ConfigurableForm>
        </div>
      ) : (
        <div className="space-y-6 animate-in fade-in slide-in-from-right duration-300">
          <div className="text-center space-y-4">
            <CheckCircle className="h-16 w-16 text-primary mx-auto" aria-hidden="true" />
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground leading-relaxed">
                If an account with that email exists, a password reset link has been sent. Please
                check your inbox and spam folder.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <Button
              variant="outline"
              onClick={() => {
                setIsSubmitted(false);
                resetRequestMutation.reset();
              }}
              className="w-full"
            >
              Try another email
            </Button>

            <BackToLogin />
          </div>
        </div>
      )}
    </AuthLayout>
  );
}
