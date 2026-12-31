import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '@services/api';
import { API_CONFIG } from '@config/api.config';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { Button } from '@/design-system';
import { AuthLayout } from '../components/AuthLayout';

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

  const copy = {
    loading: { title: 'Verifying your email', subtitle: 'This takes a few seconds' },
    success: { title: 'Email verified', subtitle: message },
    error: { title: 'Verification failed', subtitle: message },
  }[status];

  return (
    <AuthLayout
      visualProps={{
        title: 'One link, then you are in.',
        description: 'Verifying your email activates your account.',
      }}
      title={copy.title}
      subtitle={copy.subtitle}
    >
      <div className="text-center" role="status">
        {status === 'loading' && (
          <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" aria-hidden="true" />
        )}

        {status === 'success' && (
          <>
            <CheckCircle2 className="mx-auto h-12 w-12 text-success" aria-hidden="true" />
            <p className="mt-4 text-sm text-muted-foreground">Taking you to the login page...</p>
          </>
        )}

        {status === 'error' && (
          <>
            <XCircle className="mx-auto h-12 w-12 text-destructive" aria-hidden="true" />
            <div className="mt-6 space-y-3">
              <Button variant="default" onClick={() => navigate('/login')} className="w-full">
                Go to login
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('/resend-verification')}
                className="w-full"
              >
                Resend verification email
              </Button>
            </div>
          </>
        )}
      </div>
    </AuthLayout>
  );
}
