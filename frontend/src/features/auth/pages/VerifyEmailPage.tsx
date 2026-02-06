import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { api } from '@services/api';
import { API_CONFIG } from '@config/api.config';
import { CheckCircle2, XCircle, Loader2, ArrowLeft } from 'lucide-react';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const token = searchParams.get('token');

    if (!token) {
      setStatus('error');
      setMessage('Invalid verification link');
      return;
    }

    const verifyEmail = async () => {
      try {
        const response = await api.post(API_CONFIG.endpoints.auth.verifyEmail, { token });
        setStatus('success');
        setMessage((response as any).message || 'Email verified successfully!');

        // Redirect to login after 3 seconds
        setTimeout(() => {
          navigate('/login');
        }, 3000);
      } catch (error: any) {
        setStatus('error');
        setMessage(
          error?.response?.data?.message || 'Failed to verify email. The link may have expired.',
        );
      }
    };

    verifyEmail();
  }, [searchParams, navigate]);

  return (
    <div className="flex min-h-screen bg-background">
      {/* Left Side - Content */}
      <div className="flex w-full flex-col justify-center px-4 py-12 sm:px-6 lg:flex-none lg:px-20 xl:px-24 bg-background border-r border-border/50">
        <div className="mx-auto w-full max-w-sm lg:w-96">
          <div className="text-center space-y-6 animate-in fade-in duration-500">
            {status === 'loading' && (
              <>
                <div className="flex justify-center">
                  <Loader2 className="w-16 h-16 text-primary mx-auto mb-4 animate-spin" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl font-bold tracking-tight text-foreground">
                    Verifying Email
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Please wait while we verify your email address...
                  </p>
                </div>
              </>
            )}

            {status === 'success' && (
              <>
                <div className="flex justify-center">
                  <div className="relative">
                    <div className="absolute inset-0 bg-green-500/20 blur-2xl rounded-full" />
                    <CheckCircle2 className="relative w-16 h-16 text-green-500 mx-auto mb-4" />
                  </div>
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl font-bold tracking-tight text-foreground">
                    Email Verified!
                  </h2>
                  <p className="text-sm text-muted-foreground">{message}</p>
                  <p className="text-xs text-muted-foreground/70">Redirecting to login page...</p>
                </div>
              </>
            )}

            {status === 'error' && (
              <>
                <div className="flex justify-center">
                  <div className="relative">
                    <div className="absolute inset-0 bg-destructive/20 blur-2xl rounded-full" />
                    <XCircle className="relative w-16 h-16 text-destructive mx-auto mb-4" />
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <h2 className="text-2xl font-bold tracking-tight text-foreground">
                      Verification Failed
                    </h2>
                    <p className="text-sm text-muted-foreground">{message}</p>
                  </div>

                  <div className="space-y-3 pt-2">
                    <button
                      onClick={() => navigate('/login')}
                      className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-all duration-200 active:scale-[0.98]"
                    >
                      Go to Login
                    </button>
                    <button
                      onClick={() => navigate('/resend-verification')}
                      className="w-full rounded-lg border border-border bg-card hover:bg-accent/50 px-4 py-2.5 text-sm font-medium text-foreground transition-all duration-200 active:scale-[0.98]"
                    >
                      Resend Verification Email
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Right Side - Visual */}
      <div className="relative hidden w-0 flex-1 lg:block">
        <div className="absolute inset-0 bg-zinc-900">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-accent/20 mix-blend-overlay" />
          <div className="flex h-full items-center justify-center p-12">
            <div className="max-w-lg text-center space-y-8">
              <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl font-sans">
                Welcome to FMS
              </h1>
              <p className="text-lg text-zinc-400">
                Verify your email to get started with the most powerful financial management system.
              </p>

              {/* Abstract Visual Element */}
              <div className="relative mx-auto w-64 h-64 mt-12">
                <div className="absolute inset-0 rounded-full border border-white/10 animate-pulse" />
                <div className="absolute inset-12 rounded-full border border-white/20" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-24 h-24 bg-white/5 rounded-full backdrop-blur-xl border border-white/10 flex items-center justify-center">
                    <div className="w-12 h-12 bg-primary rounded-full opacity-80 blur-xl" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
