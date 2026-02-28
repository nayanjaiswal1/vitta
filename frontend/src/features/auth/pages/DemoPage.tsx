import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useAuthStore } from '@stores/authStore';
import { authApi } from '@services/api';
import { Loader2, Play, AlertCircle, CheckCircle2, Users, TrendingUp, Shield } from 'lucide-react';

export default function DemoPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const hasAttemptedLogin = useRef(false); // Track if we've already attempted login

  const demoLoginMutation = useMutation({
    mutationFn: authApi.demoLogin,
    onSuccess: (data: any) => {
      if (data?.data?.user || data?.user) {
        const user = data?.data?.user || data?.user;
        setAuth(user);
        navigate('/');
      }
    },
    onError: (error: any) => {
      console.error('Demo login failed:', error);
    },
  });

  // If already authenticated, redirect to dashboard
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  // Auto-login to demo on page load (only once using ref to prevent React StrictMode double-render)
  useEffect(() => {
    if (!isAuthenticated && !hasAttemptedLogin.current) {
      hasAttemptedLogin.current = true;
      demoLoginMutation.mutate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800 px-4 py-8">
      <div className="w-full max-w-lg space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-br from-primary to-primary/80 shadow-card-hover shadow-primary/30 mb-2">
            <Play className="h-6 w-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Welcome to Demo Mode
          </h1>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto">
            Exploring the Financial Management System with sample data
          </p>
        </div>

        {/* Status Card */}
        <div className="bg-card border border-border rounded-xl shadow-card-hover overflow-hidden">
          <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-4 border-b border-border">
            <div className="flex items-center justify-center gap-2">
              {demoLoginMutation.isPending && (
                <>
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  <span className="text-sm font-semibold text-foreground">
                    Preparing your demo environment...
                  </span>
                </>
              )}
              {demoLoginMutation.isSuccess && (
                <>
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span className="text-sm font-semibold text-foreground">
                    Demo loaded! Redirecting...
                  </span>
                </>
              )}
              {demoLoginMutation.isError && (
                <>
                  <AlertCircle className="h-5 w-5 text-destructive" />
                  <span className="text-sm font-semibold text-foreground">Unable to load demo</span>
                </>
              )}
            </div>
          </div>

          <div className="p-6 space-y-4">
            {demoLoginMutation.isPending && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-muted-foreground text-sm">
                  <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                  <span>Loading demo account...</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground text-sm">
                  <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse animation-delay-200" />
                  <span>Setting up sample transactions...</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground text-sm">
                  <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse animation-delay-400" />
                  <span>Preparing dashboard...</span>
                </div>
              </div>
            )}

            {demoLoginMutation.isError && (
              <>
                <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-destructive">
                        Demo mode is currently unavailable
                      </p>
                      <p className="text-xs text-destructive/80">
                        Please try again later or create a free account to get started.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => demoLoginMutation.mutate()}
                    className="flex-1 inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium border border-border bg-background text-foreground hover:bg-accent transition-colors"
                  >
                    Try Again
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/register')}
                    className="flex-1 inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                  >
                    Create Account
                  </button>
                </div>
              </>
            )}

            {/* Features List */}
            {!demoLoginMutation.isError && (
              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-semibold text-foreground uppercase tracking-wide">
                  Demo Features
                </h3>
                <div className="grid gap-2">
                  <div className="flex items-start gap-2 p-2.5 rounded-lg bg-accent/50">
                    <TrendingUp className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-medium text-foreground">Sample Data</p>
                      <p className="text-[11px] text-muted-foreground">
                        Pre-loaded transactions, budgets, and accounts
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 p-2.5 rounded-lg bg-accent/50">
                    <Users className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-medium text-foreground">Full Access</p>
                      <p className="text-[11px] text-muted-foreground">
                        Explore all features (some actions restricted)
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 p-2.5 rounded-lg bg-accent/50">
                    <Shield className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-medium text-foreground">Safe Environment</p>
                      <p className="text-[11px] text-muted-foreground">
                        No real data - perfect for testing
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-sm text-muted-foreground">
          Ready to get started?{' '}
          <button
            onClick={() => navigate('/register')}
            className="font-semibold text-primary hover:text-primary/80 underline-offset-4 hover:underline transition-all"
          >
            Create a free account
          </button>
        </p>
      </div>
    </div>
  );
}
