import { useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '@services/api';
import { ConfigurableForm } from '@components/form/ConfigurableForm';
import { resetPasswordFormConfig, ResetPasswordFormData } from '../config/authFormConfigs';
import { AlertCircle, CheckCircle, ArrowLeft, Check, X } from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout';
import { BackToLogin } from '../components/BackToLogin';

interface PasswordStrength {
  score: number;
  label: string;
  color: string;
}

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [isSuccess, setIsSuccess] = useState(false);
  const [password, setPassword] = useState('');

  const resetPasswordMutation = useMutation({
    mutationFn: ({ token, password }: { token: string; password: string }) =>
      authApi.resetPassword(token, password),
    onSuccess: () => {
      setIsSuccess(true);
    },
  });

  // Password validation rules
  const passwordValidation = useMemo(() => {
    return {
      minLength: password.length >= 8,
      hasUppercase: /[A-Z]/.test(password),
      hasLowercase: /[a-z]/.test(password),
      hasNumberOrSpecial: /[\d!@#$%^&*(),.?":{}|<>]/.test(password),
    };
  }, [password]);

  // Calculate password strength
  const passwordStrength: PasswordStrength = useMemo(() => {
    if (!password) return { score: 0, label: '', color: '' };

    const validCount = Object.values(passwordValidation).filter(Boolean).length;

    if (validCount === 4 && password.length >= 12) {
      return { score: 100, label: 'Strong', color: 'bg-success' };
    } else if (validCount === 4) {
      return { score: 75, label: 'Good', color: 'bg-primary' };
    } else if (validCount >= 2) {
      return { score: 50, label: 'Fair', color: 'bg-warning' };
    } else {
      return { score: 25, label: 'Weak', color: 'bg-error' };
    }
  }, [password, passwordValidation]);

  const handleSubmit = async (data: ResetPasswordFormData) => {
    if (!token) return;
    await resetPasswordMutation.mutateAsync({ token, password: data.password });
  };

  // Show error if no token
  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
        <div className="w-full max-w-md space-y-8 text-center">
          <div className="space-y-2">
            <h1>This reset link does not work</h1>
            <p className="text-sm text-muted-foreground">It is incomplete or has expired</p>
          </div>

          <div className="rounded-md bg-destructive/10 border border-destructive/20 p-4">
            <div className="flex items-center justify-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              <p className="text-sm text-destructive font-medium">
                Please request a new password reset link.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <Link
              to="/forgot-password"
              className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Request New Link
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center justify-center text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AuthLayout
      visualProps={{
        title: 'Choose a new password.',
        description: 'Saving it signs you out on every device, so only you can get back in.',
      }}
      title={isSuccess ? 'Password changed' : 'Set new password'}
      subtitle={
        isSuccess
          ? 'Your password is reset, and all your devices are signed out'
          : 'Use at least 8 characters'
      }
    >
      {!isSuccess ? (
        <div className="space-y-6">
          <ConfigurableForm
            config={resetPasswordFormConfig}
            onSubmit={handleSubmit}
            isLoading={resetPasswordMutation.isPending}
            submitLabel="Reset Password"
            onFieldChange={(name, value) => {
              if (name === 'password') setPassword(String(value ?? ''));
            }}
            renderFieldExtra={(name) =>
              name === 'password' && password ? (
                <div className="mt-3 space-y-3">
                  {/* Password Strength Indicator */}
                  {password && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">Strength</span>
                        <span
                          className={`text-xs font-medium ${
                            passwordStrength.score >= 75
                              ? 'text-success'
                              : passwordStrength.score >= 50
                                ? 'text-warning'
                                : 'text-destructive'
                          }`}
                        >
                          {passwordStrength.label}
                        </span>
                      </div>
                      <div className="w-full bg-secondary rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${passwordStrength.color}`}
                          style={{ width: `${passwordStrength.score}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Password Requirements */}
                  {password && (
                    <div className="rounded-lg bg-secondary/50 p-3 space-y-2 border border-border/50">
                      <p className="text-xs font-medium text-muted-foreground">Requirements:</p>
                      <div className="space-y-1">
                        <ValidationItem
                          isValid={passwordValidation.minLength}
                          text="At least 8 characters"
                        />
                        <ValidationItem
                          isValid={passwordValidation.hasUppercase}
                          text="One uppercase letter"
                        />
                        <ValidationItem
                          isValid={passwordValidation.hasLowercase}
                          text="One lowercase letter"
                        />
                        <ValidationItem
                          isValid={passwordValidation.hasNumberOrSpecial}
                          text="One number or special character"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ) : null
            }
          >
            {resetPasswordMutation.error && (
              <div className="rounded-md bg-destructive/10 border border-destructive/20 p-3 mb-4 animate-in slide-in-from-top-1">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0" />
                  <p className="text-xs text-destructive font-medium">
                    Failed to reset password. The link may be invalid or expired.
                  </p>
                </div>
              </div>
            )}

            <BackToLogin />
          </ConfigurableForm>
        </div>
      ) : (
        <div className="space-y-6 animate-in fade-in slide-in-from-right duration-300">
          <div className="rounded-xl bg-primary/5 border border-primary/10 p-6">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-primary" />
              </div>
              <div className="space-y-1">
                <h3 className="font-medium text-foreground">Password Reset Complete</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Your password has been successfully updated. You can now use your new password to
                  sign in.
                </p>
              </div>
            </div>
          </div>

          <Link
            to="/login"
            className="flex w-full items-center justify-center rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-all duration-200 active:scale-[0.98]"
          >
            Sign in
          </Link>
        </div>
      )}
    </AuthLayout>
  );
}

// Helper component for validation items
function ValidationItem({ isValid, text }: { isValid: boolean; text: string }) {
  return (
    <div className="flex items-center text-xs">
      {isValid ? (
        <Check className="h-3 w-3 mr-2 text-success" />
      ) : (
        <X className="h-3 w-3 mr-2 text-muted-foreground" />
      )}
      <span className={isValid ? 'text-success' : 'text-muted-foreground'}>{text}</span>
    </div>
  );
}
