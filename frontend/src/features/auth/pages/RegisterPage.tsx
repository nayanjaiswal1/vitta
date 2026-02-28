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
  const { setAuth, user, logout } = useAuthStore();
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
    title: (
      <>
        Join the financial <br />
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 to-yellow-400">
          revolution today.
        </span>
      </>
    ),
    description:
      'Start your journey towards financial freedom. Create an account in minutes and take control of your wealth.',
    features: [
      {
        icon: <CheckCircle2 className="w-4 h-4 text-emerald-300" />,
        title: 'Free Forever',
        description: 'No hidden fees or premium tiers. All features included.',
      },
      {
        icon: <Zap className="w-4 h-4 text-yellow-300" />,
        title: 'Quick Setup',
        description: 'Get started in under 2 minutes with our simple onboarding.',
      },
      {
        icon: <ShieldCheck className="w-4 h-4 text-blue-300" />,
        title: 'Privacy First',
        description: 'Your data is encrypted and never shared with third parties.',
      },
    ],
    testimonial: {
      quote:
        "FMS transformed how I manage my finances. It's intuitive, powerful, and completely free!",
      author: 'John Doe',
      role: 'Product Designer',
    },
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
        <div className="rounded-lg bg-blue-500/10 border border-blue-500/20 p-4 mb-4">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-blue-700 dark:text-blue-300">
                Upgrading from Demo Mode
              </p>
              <p className="text-xs text-blue-600 dark:text-blue-400">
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
          className="group relative inline-flex items-center justify-center whitespace-nowrap rounded-xl text-sm font-semibold ring-offset-background transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-gradient-to-r from-primary via-primary to-primary/90 text-primary-foreground hover:shadow-xl hover:shadow-primary/30 hover:scale-[1.02] active:scale-[0.98] h-12 px-8 w-full shadow-card-hover shadow-primary/20 overflow-hidden"
        >
          {/* Shine effect on hover */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-700" />
          <span className="relative flex items-center gap-2">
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
