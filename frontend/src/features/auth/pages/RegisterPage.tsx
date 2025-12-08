import { useNavigate, Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useAuthStore } from '@stores/authStore';
import { authApi } from '@services/api';
import { ConfigurableForm } from '@components/form/ConfigurableForm';
import { registerFormConfig, RegisterFormData } from '../config/authFormConfigs';
import { AlertCircle, Loader2, CheckCircle2, ShieldCheck, Zap, ArrowRight } from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout';
import { SocialAuth } from '../components/SocialAuth';

export default function RegisterPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);

  const registerMutation = useMutation({
    mutationFn: authApi.register,
    onSuccess: (data: any) => {
      if (data?.data?.user || data?.user) {
        const user = data?.data?.user || data?.user;
        setAuth(user);
        navigate('/');
      } else {
        console.error('Registration response missing required data:', data);
      }
    },
    onError: (error: any) => {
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
      title="Create an account"
      subtitle="Enter your details to get started"
    >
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
          className="inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-11 px-8 w-full shadow-lg shadow-primary/20 group"
        >
          {registerMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {registerMutation.isPending ? (
            'Creating account...'
          ) : (
            <>
              Create account
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </>
          )}
        </button>
      </ConfigurableForm>

      <SocialAuth mode="signup" />

      <p className="px-8 text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-semibold text-primary hover:text-primary/80 underline-offset-4 hover:underline transition-all"
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
