import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi } from '@services/api';
import { useAuthStore } from '@stores/authStore';

interface Auth2FAState {
  require2FA: boolean;
  tempToken: string;
  email: string;
  password: string;
}

export function useAuth2FA() {
  const queryClient = useQueryClient();
  const setAuth = useAuthStore((state) => state.setAuth);

  // Get 2FA state from React Query cache
  const get2FAState = (): Auth2FAState => {
    return (
      queryClient.getQueryData(['auth', '2fa-state']) || {
        require2FA: false,
        tempToken: '',
        email: '',
        password: '',
      }
    );
  };

  // Update 2FA state in React Query cache
  const update2FAState = (updates: Partial<Auth2FAState>) => {
    queryClient.setQueryData(['auth', '2fa-state'], (prev: Auth2FAState | undefined) => ({
      ...(prev || { require2FA: false, tempToken: '', email: '', password: '' }),
      ...updates,
    }));
  };

  // Login mutation
  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: (data: any) => {
      if (data?.data?.requires2FA || data?.requires2FA) {
        update2FAState({
          require2FA: true,
        });
      } else if (data?.data?.user || data?.user) {
        const user = data?.data?.user || data?.user;
        setAuth(user);
        reset2FAState();
      } else {
        console.error('Login response missing required data:', data);
      }
    },
    onError: (error: any) => {
      console.error('Login failed:', error);
    },
  });

  // 2FA verification mutation
  const verify2FAMutation = useMutation({
    mutationFn: authApi.login2FA,
    onSuccess: (data: any) => {
      if (data?.data?.user || data?.user) {
        const user = data?.data?.user || data?.user;
        setAuth(user);
        reset2FAState();
      }
    },
    onError: (error: any) => {
      console.error('2FA verification failed:', error);
    },
  });

  // Reset 2FA state
  const reset2FAState = () => {
    queryClient.setQueryData(['auth', '2fa-state'], {
      require2FA: false,
      tempToken: '',
      email: '',
      password: '',
    });
  };

  // Handle initial login
  const handleLogin = async (email: string, password: string) => {
    update2FAState({ email, password });
    await loginMutation.mutateAsync({ email, password });
  };

  // Handle 2FA code submission
  const handle2FAVerification = async (code: string) => {
    const state = get2FAState();
    await verify2FAMutation.mutateAsync({
      email: state.email,
      password: state.password,
      twoFactorCode: code,
    });
  };

  const state = get2FAState();

  return {
    // State
    require2FA: state.require2FA,
    tempToken: state.tempToken,
    email: state.email,

    // Mutations
    loginMutation,
    verify2FAMutation,

    // Actions
    handleLogin,
    handle2FAVerification,
    reset2FAState,
  };
}
