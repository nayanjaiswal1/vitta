import { useNavigate, Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useAuthStore } from '@stores/authStore';
import { authApi } from '@services/api';
import { ConfigurableForm } from '@components/form/ConfigurableForm';
import { registerFormConfig, RegisterFormData } from '../config/authFormConfigs';
import {
  AlertCircle,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  Zap,
  ArrowRight,
  Info,
} from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout';
import { SocialAuth } from '../components/SocialAuth';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { setAuth, user } = useAuthStore();
  const isDemoUser = user?.isDemo;

  const registerMutation = useMutation({
    mutationFn: authApi.register,
    onSuccess: (data: { data?: { user?: unknown }; user?: unknown }) => {
      if (data?.data?.user || data?.user) {
        const user = data?.data?.user || data?.user;
        setAuth(user as any);
        navigate('/');
      } else {
        console.error('Registration response missing required data:', data);
      }
    },
    onError: (error: Error) => {
      console.error('Registration failed:', error);
    },
  });

  const handleRegisterSubmit = async (data: RegisterFormData) => {
    const { confirmPassword, ...registerData } = data;
    await registerMutation.mutateAsync(registerData);
  };

  const visualProps = {
    title: 'Start tracking in a couple of minutes.',
    description:
      'Create an account, connect or import your transactions, and get a running view of your finances.',
    features: [
      {
        icon: <CheckCircle2 className="h-4 w-4" />,
        title: 'Free, all features',
        description: 'no tiers and no hidden fees',
      },
      {
        icon: <Zap className="h-4 w-4" />,
        title: 'Quick setup',
        description: 'under two minutes to your first import',
      },
      {
        icon: <ShieldCheck className="h-4 w-4" />,
        title: 'Privacy first',
        description: 'encrypted, never shared with third parties',
      },
    ],
  };

  return (
    <AuthLayout
      visualProps={visualProps}
      title={isDemoUser ? 'Upgrade from Demo' : 'Create an account'}
      subtitle={
        isDemoUser
          ? 'Create your account to save your progress'
          : 'Enter your details to get started'
      }
    >
      {isDemoUser && (
        <div className="rounded-lg bg-primary/10/10 border border-primary/20/20 p-4 mb-4">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-primary text-primary">
                Upgrading from Demo Mode
              </p>
              <p className="text-xs text-primary text-primary">
                Your demo session will end once you create a real account. Demo data won't be
                transferred.
              </p>
            </div>
          </div>
        </div>
      )}
      <ConfigurableForm
        config={registerFormConfig}
        onSubmit={handleRegisterSubmit}
        isLoading={registerMutation.isPending}
        submitLabel="Create account"
        hideButtons
        className="space-y-3"
      >
        {registerMutation.error && (
          <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-4 mb-4 animate-in slide-in-from-top-2">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0" />
              <p className="text-sm text-destructive font-medium">
                Registration failed. Please try again.
              </p>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={registerMutation.isPending}
          className="inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-button bg-primary px-6 text-base font-medium text-primary-foreground shadow-button transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50"
        >
          <span className="flex items-center gap-2">
            {registerMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {registerMutation.isPending ? (
              'Creating account...'
            ) : (
              <>
                Create account
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </>
            )}
          </span>
        </button>
      </ConfigurableForm>

      <SocialAuth mode="signup" />

      <p className="text-center text-sm text-muted-foreground pt-2">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-semibold text-primary hover:text-primary/80 underline-offset-4 hover:underline transition-all duration-200 inline-flex items-center gap-1 group"
        >
          <span className="inline-block transition-transform group-hover:-translate-x-0.5">←</span>
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
