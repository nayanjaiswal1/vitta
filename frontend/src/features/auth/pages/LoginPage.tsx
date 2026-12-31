import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ConfigurableForm } from '@components/form/ConfigurableForm';
import { loginFormConfig, LoginFormData } from '../config/authFormConfigs';
import { AlertCircle, Loader2, CheckCircle2, ShieldCheck } from 'lucide-react';
import TwoFactorInput from '@components/2fa/TwoFactorInput';
import { Button, Input, Label } from '@/design-system';
import { AuthLayout } from '../components/AuthLayout';
import { SocialAuth } from '../components/SocialAuth';
import { useAuth2FA } from '../hooks/useAuth2FA';
import { useAuthStore } from '@stores/authStore';
import { takeReturnPath } from '../lib/return-path';

export default function LoginPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [useBackupCode, setUseBackupCode] = useState(false);
  const { require2FA, loginMutation, verify2FAMutation, handleLogin, handle2FAVerification } =
    useAuth2FA();

  // Navigate to dashboard if already authenticated
  useEffect(() => {
    if (user) {
      navigate(takeReturnPath(), { replace: true });
    }
  }, [user, navigate]);

  const handleLoginSubmit = async (data: LoginFormData) => {
    await handleLogin(data.email, data.password);
  };

  const handle2FASubmit = (code: string) => {
    // The failure is shown below the input.
    handle2FAVerification(code).catch(() => setTwoFactorCode(''));
  };

  if (require2FA) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
        <div className="w-full max-w-md space-y-8 animate-in fade-in zoom-in duration-300">
          <div className="text-center">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Two-Factor Authentication
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {useBackupCode
                ? 'Enter one of the backup codes you saved. Each works once.'
                : 'Enter the code from your authenticator app'}
            </p>
          </div>

          <div className="bg-card border border-border rounded-xl p-8 shadow-card">
            {useBackupCode ? (
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  handle2FASubmit(twoFactorCode.trim());
                }}
              >
                <Label htmlFor="backup-code">Backup code</Label>
                <Input
                  id="backup-code"
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  pattern="\s*[0-9a-fA-F]{8}\s*"
                  title="8 characters, 0-9 and A-F"
                  placeholder="1A2B3C4D"
                  required
                />
                <Button type="submit" className="w-full" disabled={verify2FAMutation.isPending}>
                  Sign in
                </Button>
              </form>
            ) : (
              <TwoFactorInput
                value={twoFactorCode}
                onChange={setTwoFactorCode}
                onComplete={handle2FASubmit}
                disabled={verify2FAMutation.isPending}
              />
            )}
            {verify2FAMutation.error && (
              <p role="alert" className="mt-4 text-center text-sm text-destructive">
                {(verify2FAMutation.error as any)?.response?.data?.error?.message ||
                  'That code did not work. Try again.'}
              </p>
            )}
            <Button
              variant="link"
              size="sm"
              className="mt-4 w-full"
              onClick={() => {
                setUseBackupCode(!useBackupCode);
                setTwoFactorCode('');
                verify2FAMutation.reset();
              }}
            >
              {useBackupCode ? 'Use your authenticator app' : 'Use a backup code'}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const visualProps = {
    title: 'Every account, one clear picture.',
    description:
      'Track spending across your accounts, set budgets that hold, and see where the month actually went.',
    features: [
      {
        icon: <CheckCircle2 className="h-4 w-4" />,
        title: 'Automatic categorisation',
        description: 'imported transactions sorted as they arrive',
      },
      {
        icon: <ShieldCheck className="h-4 w-4" />,
        title: 'Your data is yours',
        description: 'export everything or delete your account from Settings',
      },
    ],
  };

  return (
    <AuthLayout
      visualProps={visualProps}
      title="Welcome back"
      subtitle="Enter your credentials to access your account"
    >
      <ConfigurableForm
        config={loginFormConfig}
        onSubmit={handleLoginSubmit}
        isLoading={loginMutation.isPending}
        submitLabel="Sign in"
        hideButtons
        renderFieldExtra={(field) => {
          if (field === 'password') {
            return (
              <div className="flex justify-end mt-1.5">
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-primary hover:text-primary/80 transition-colors duration-200"
                >
                  Forgot password?
                </Link>
              </div>
            );
          }
          return null;
        }}
      >
        {loginMutation.error && (
          <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-4 mb-6 animate-in slide-in-from-top-2">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0" />
              <p className="text-sm text-destructive font-medium">Invalid email or password</p>
            </div>
          </div>
        )}

        <Button type="submit" disabled={loginMutation.isPending} size="lg" className="w-full">
          <span className="flex items-center gap-2">
            {loginMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {loginMutation.isPending ? 'Signing in...' : 'Sign in'}
          </span>
        </Button>
      </ConfigurableForm>

      <SocialAuth mode="signin" />

      <p className="text-center text-sm text-muted-foreground pt-2">
        Don't have an account?{' '}
        <Link
          to="/register"
          className="font-semibold text-primary hover:text-primary/80 underline-offset-4 hover:underline transition-all duration-200 inline-flex items-center gap-1 group"
        >
          Sign up
          <span className="inline-block transition-transform group-hover:translate-x-0.5">→</span>
        </Link>
      </p>
    </AuthLayout>
  );
}
