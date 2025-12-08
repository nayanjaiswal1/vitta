import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useAuthStore } from '@stores/authStore';
import { authApi } from '@services/api';
import { ConfigurableForm } from '@components/form/ConfigurableForm';
import { loginFormConfig, LoginFormData } from '../config/authFormConfigs';
import { AlertCircle, Loader2, CheckCircle2, ShieldCheck } from 'lucide-react';
import TwoFactorInput from '@components/2fa/TwoFactorInput';
import { AuthLayout } from '../components/AuthLayout';
import { SocialAuth } from '../components/SocialAuth';

export default function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [show2FA, setShow2FA] = useState(false);
  const [tempToken, setTempToken] = useState('');
  const [emailFor2FA, setEmailFor2FA] = useState('');
  const [passwordFor2FA, setPasswordFor2FA] = useState('');

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: (data: any) => {
      if (data.require2FA) {
        setShow2FA(true);
        setTempToken(data.tempToken);
      } else if (data?.data?.user || data?.user) {
        const user = data?.data?.user || data?.user;
        setAuth(user);
        navigate('/');
      } else {
        console.error('Login response missing required data:', data);
      }
    },
    onError: (error: any) => {
      console.error('Login failed:', error);
    },
  });

  const login2FAMutation = useMutation({
    mutationFn: authApi.login2FA,
    onSuccess: (data: any) => {
      if (data?.data?.user || data?.user) {
        const user = data?.data?.user || data?.user;
        setAuth(user);
        navigate('/');
      }
    },
  });


  const handleLoginSubmit = async (data: LoginFormData) => {
    setEmailFor2FA(data.email);
    setPasswordFor2FA(data.password);
    await loginMutation.mutateAsync(data);
  };

  const handle2FASubmit = (code: string) => {
    login2FAMutation.mutate({
      email: emailFor2FA,
      password: passwordFor2FA,
      code,
    });
  };

  if (show2FA) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
        <div className="w-full max-w-md space-y-8 animate-in fade-in zoom-in duration-300">
          <div className="text-center">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Two-Factor Authentication
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Enter the code from your authenticator app
            </p>
          </div>

          <div className="bg-card border border-border rounded-xl p-8 shadow-sm">
            <TwoFactorInput
              length={6}
              onComplete={handle2FASubmit}
              isLoading={login2FAMutation.isPending}
              error={login2FAMutation.isError}
            />
          </div>
        </div>
      </div>
    );
  }

  const visualProps = {
    title: (
      <>
        Master your money, <br />
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 to-yellow-400">
          Design your future.
        </span>
      </>
    ),
    description:
      'Experience the next generation of financial management. AI-driven insights, automated tracking, and bank-level security.',
    features: [
      {
        icon: <CheckCircle2 className="w-6 h-6 text-emerald-300" />,
        title: 'Smart Analytics',
        description: 'Real-time spending insights',
      },
      {
        icon: <ShieldCheck className="w-6 h-6 text-blue-300" />,
        title: 'Bank Security',
        description: '256-bit encryption',
      },
    ],
    stats: (
      <>
        <div className="flex -space-x-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="w-10 h-10 rounded-full border-2 border-indigo-500 bg-slate-800 flex items-center justify-center overflow-hidden"
            >
              <img
                src={`https://i.pravatar.cc/100?img=${i + 10}`}
                alt="User"
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-1">
            <div className="flex text-yellow-400">
              {[1, 2, 3, 4, 5].map((i) => (
                <svg key={i} className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              ))}
            </div>
            <span className="font-bold">5.0</span>
          </div>
          <p className="text-xs text-white/60">Trusted by 10,000+ users</p>
        </div>
      </>
    ),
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
          if (field.name === 'password') {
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

        <button
          type="submit"
          disabled={loginMutation.isPending}
          className="group relative inline-flex items-center justify-center whitespace-nowrap rounded-xl text-sm font-semibold ring-offset-background transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-gradient-to-r from-primary via-primary to-primary/90 text-primary-foreground hover:shadow-xl hover:shadow-primary/30 hover:scale-[1.02] active:scale-[0.98] h-12 px-8 w-full shadow-lg shadow-primary/20 overflow-hidden"
        >
          {/* Shine effect on hover */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-700" />
          <span className="relative flex items-center gap-2">
            {loginMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {loginMutation.isPending ? 'Signing in...' : 'Sign in'}
          </span>
        </button>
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
