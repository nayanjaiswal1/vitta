import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { sessionsApi } from '@services/api';
import { Monitor, Smartphone, Tablet, MapPin, Clock, AlertTriangle, LogOut } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import { getAxiosErrorMessage } from '@/utils/response';

interface DeviceInfo {
  browser: string;
  browserVersion: string;
  os: string;
  osVersion: string;
  deviceType: 'Desktop' | 'Mobile' | 'Tablet';
}

interface Session {
  id: string;
  deviceInfo: DeviceInfo;
  ipAddress: string;
  location?: string;
  lastActive: string;
  createdAt: string;
  isActive: boolean;
  isCurrent: boolean;
}

export default function SessionsTab() {
  const queryClient = useQueryClient();
  const [showRevokeAllConfirm, setShowRevokeAllConfirm] = useState(false);
  const [revokeSessionId, setRevokeSessionId] = useState<string | null>(null);

  // Fetch sessions
  const {
    data: sessions = [],
    isLoading,
    error,
    refetch,
  } = useQuery<Session[]>({
    queryKey: ['sessions'],
    queryFn: async () => {
      const response = await sessionsApi.getAll();
      return response;
    },
    refetchInterval: 30000, // Auto-refresh every 30 seconds
  });

  // Revoke single session mutation
  const revokeMutation = useMutation({
    mutationFn: (sessionId: string) => sessionsApi.revoke(sessionId),
    onSuccess: () => {
      toast.success('Session revoked successfully');
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      setRevokeSessionId(null);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to revoke session');
    },
  });

  // Revoke all sessions mutation
  const revokeAllMutation = useMutation({
    mutationFn: () => sessionsApi.revokeAll(),
    onSuccess: (data: any) => {
      toast.success(data.message || 'All other sessions revoked successfully');
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      setShowRevokeAllConfirm(false);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to revoke sessions');
    },
  });

  const handleRevokeSession = (sessionId: string) => {
    revokeMutation.mutate(sessionId);
  };

  const handleRevokeAll = () => {
    revokeAllMutation.mutate();
  };

  const getDeviceIcon = (deviceType: string) => {
    switch (deviceType) {
      case 'Mobile':
        return <Smartphone className="h-6 w-6" />;
      case 'Tablet':
        return <Tablet className="h-6 w-6" />;
      default:
        return <Monitor className="h-6 w-6" />;
    }
  };

  const getDeviceName = (deviceInfo: DeviceInfo) => {
    return `${deviceInfo.browser} on ${deviceInfo.os}`;
  };

  const otherSessions = Array.isArray(sessions) ? sessions.filter((s) => !s.isCurrent) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Active Sessions</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage and monitor devices that are currently logged in to your account
          </p>
        </div>

        {otherSessions.length > 0 && (
          <button
            onClick={() => setShowRevokeAllConfirm(true)}
            disabled={revokeAllMutation.isPending}
            className="rounded-lg border border-destructive/50 px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50 sm:flex-shrink-0 transition-colors"
          >
            <span className="hidden sm:inline">Logout All Other Devices</span>
            <span className="sm:hidden">Logout Other Devices</span>
          </button>
        )}
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
          <div className="flex gap-3">
            <AlertTriangle className="h-5 w-5 flex-shrink-0 text-destructive" />
            <div>
              <h4 className="font-medium text-destructive">Error loading sessions</h4>
              <p className="mt-1 text-sm text-destructive/80">
                {getAxiosErrorMessage(error, 'Failed to load sessions')}
              </p>
              <button
                onClick={() => refetch()}
                className="mt-2 text-sm font-medium text-destructive underline hover:text-destructive/80 transition-colors"
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sessions List */}
      {!isLoading && !error && (
        <div className="space-y-4">
          {Array.isArray(sessions) &&
            sessions.map((session) => (
              <div
                key={session.id}
                className={`rounded-lg border p-4 ${
                  session.isCurrent ? 'border-primary/50 bg-primary/5' : 'border-border bg-card'
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex gap-3 md:gap-4">
                    <div
                      className={`flex h-10 w-10 md:h-12 md:w-12 flex-shrink-0 items-center justify-center rounded-full ${
                        session.isCurrent
                          ? 'bg-primary/10 text-primary'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {getDeviceIcon(session.deviceInfo.deviceType)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-semibold text-foreground break-words">
                          {getDeviceName(session.deviceInfo)}
                        </h4>
                        {session.isCurrent && (
                          <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground whitespace-nowrap">
                            Current Session
                          </span>
                        )}
                      </div>

                      <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <Monitor className="h-4 w-4 flex-shrink-0" />
                          <span className="break-words">
                            {session.deviceInfo.browser} {session.deviceInfo.browserVersion}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 flex-shrink-0" />
                          <span className="break-all">{session.ipAddress}</span>
                          {session.location && (
                            <span className="break-words"> • {session.location}</span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 flex-shrink-0" />
                          <span>
                            Last active{' '}
                            {formatDistanceToNow(new Date(session.lastActive), {
                              addSuffix: true,
                            })}
                          </span>
                        </div>

                        <div className="text-xs text-muted-foreground/70">
                          Signed in{' '}
                          {formatDistanceToNow(new Date(session.createdAt), { addSuffix: true })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {!session.isCurrent && (
                    <button
                      onClick={() => setRevokeSessionId(session.id)}
                      disabled={revokeMutation.isPending}
                      className="flex items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-accent/50 disabled:opacity-50 sm:flex-shrink-0 transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      Revoke
                    </button>
                  )}
                </div>
              </div>
            ))}

          {(!Array.isArray(sessions) || sessions.length === 0) && (
            <div className="rounded-lg border border-border bg-card p-8 text-center">
              <Monitor className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 font-medium text-foreground">No active sessions</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                You don't have any active sessions at the moment
              </p>
            </div>
          )}
        </div>
      )}

      {/* Revoke Session Confirmation Modal */}
      {revokeSessionId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-card border border-border p-4 md:p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-foreground">Revoke Session</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Are you sure you want to revoke this session? The device will be logged out
              immediately.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
              <button
                onClick={() => setRevokeSessionId(null)}
                disabled={revokeMutation.isPending}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-accent/50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleRevokeSession(revokeSessionId)}
                disabled={revokeMutation.isPending}
                className="rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50 transition-colors"
              >
                {revokeMutation.isPending ? 'Revoking...' : 'Revoke Session'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Revoke All Sessions Confirmation Modal */}
      {showRevokeAllConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-card border border-border p-4 md:p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-foreground">Logout All Other Devices</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              This will log you out from all other devices. You will remain logged in on this
              device. Are you sure you want to continue?
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
              <button
                onClick={() => setShowRevokeAllConfirm(false)}
                disabled={revokeAllMutation.isPending}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-accent/50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleRevokeAll}
                disabled={revokeAllMutation.isPending}
                className="rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50 transition-colors"
              >
                {revokeAllMutation.isPending ? 'Logging out...' : 'Logout All Devices'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
