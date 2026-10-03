import { LoadingSpinner, Button, Badge } from '@/design-system';
import { useSessionsManagement } from '../hooks/useSessions';
import type { DeviceInfo } from '@/types/auth.types';
import { Monitor, Smartphone, Tablet, LogOut } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { getAxiosErrorMessage } from '@/utils/response';
import { useEntityModal } from '@/hooks/useEntityModal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { SettingsSection, SettingsListItem } from './SettingsSection';

const DEVICE_ICONS = { Mobile: Smartphone, Tablet } as Record<string, typeof Monitor>;

const deviceInfoObject = (d: DeviceInfo | string | undefined): DeviceInfo | null =>
  d && typeof d !== 'string' ? d : null;

const deviceName = (d: DeviceInfo | string | undefined): string => {
  if (!d) return 'Unknown device';
  if (typeof d === 'string') return d || 'Unknown device';
  return `${d.browser} on ${d.os}`;
};

/** Signed-in devices; rendered as a section of the Security page. */
export default function SessionsTab() {
  const revokeAllModal = useEntityModal<void>();
  const revokeSessionModal = useEntityModal<{ sessionId: string }>();

  const {
    sessions = [],
    isLoading,
    error,
    refetch,
    revokeSession,
    revokeAll,
    isRevoking,
    isRevokingAll,
  } = useSessionsManagement();

  const list = Array.isArray(sessions) ? sessions : [];
  const hasOthers = list.some((s) => !s.isCurrent);

  const confirmRevokeSession = () => {
    if (revokeSessionModal.entity?.sessionId) revokeSession(revokeSessionModal.entity.sessionId);
    revokeSessionModal.close();
  };

  const handleRevokeAll = () => {
    revokeAll();
    revokeAllModal.close();
  };

  return (
    <>
      <SettingsSection
        title="Signed-in devices"
        description="Log out any device you don't recognise."
        flush
        action={
          hasOthers && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => revokeAllModal.openCreate()}
              disabled={isRevokingAll}
              className="border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              Log out other devices
            </Button>
          )
        }
      >
        {isLoading ? (
          <div className="flex justify-center py-6">
            <LoadingSpinner size="sm" />
          </div>
        ) : error ? (
          <p className="px-4 py-3 text-sm text-destructive">
            {getAxiosErrorMessage(error, 'Failed to load sessions')}{' '}
            <Button variant="link" size="sm" className="h-auto p-0" onClick={() => refetch()}>
              Try again
            </Button>
          </p>
        ) : list.length === 0 ? (
          <p className="px-4 py-3 text-sm text-muted-foreground">No active sessions.</p>
        ) : (
          list.map((session) => {
            const info = deviceInfoObject(session.deviceInfo);
            const Icon = DEVICE_ICONS[info?.deviceType ?? ''] ?? Monitor;
            return (
              <SettingsListItem key={session.id}>
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium text-foreground">
                        {deviceName(session.deviceInfo)}
                      </p>
                      {session.isCurrent && <Badge variant="success">This device</Badge>}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {[
                        session.ipAddress,
                        session.location,
                        session.lastActiveAt &&
                          `active ${formatDistanceToNow(new Date(session.lastActiveAt), { addSuffix: true })}`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                </div>
                {!session.isCurrent && (
                  <Button
                    onClick={() => revokeSessionModal.openEdit({ sessionId: session.id })}
                    disabled={isRevoking}
                    variant="ghost"
                    size="sm"
                    className="self-start sm:self-auto"
                  >
                    <LogOut className="h-4 w-4" />
                    Log out
                  </Button>
                )}
              </SettingsListItem>
            );
          })
        )}
      </SettingsSection>

      <ConfirmDialog
        isOpen={revokeSessionModal.open}
        onClose={revokeSessionModal.close}
        onConfirm={confirmRevokeSession}
        title="Log out device"
        message="The device will be logged out immediately."
        confirmLabel="Log out"
        loadingLabel="Logging out..."
        variant="danger"
        isLoading={isRevoking}
      />

      <ConfirmDialog
        isOpen={revokeAllModal.open}
        onClose={revokeAllModal.close}
        onConfirm={handleRevokeAll}
        title="Log out other devices"
        message="Every other device will be logged out. You stay signed in here."
        confirmLabel="Log out all"
        loadingLabel="Logging out..."
        variant="danger"
        isLoading={isRevokingAll}
      />
    </>
  );
}
