import { useState, useEffect } from 'react';
import { useSetPageTitle } from '@/contexts/PageTitleContext';
import { SubscriptionTier } from '@/config/subscription-config';
import { User, SystemSettings } from '@/features/admin/types';
import { TABS, STATS } from '@/features/admin/config/constants';
import {
  StatCard,
  UsersTab,
  SubscriptionsTab,
  FeaturesTab,
  SettingsTab,
  EditUserDialog,
  EditSubscriptionDialog,
} from '@/features/admin/components';
import {
  useAdminUsers,
  useUpdateUserRole,
  useUpdateSubscription,
  useSuspendUser,
} from '@/features/admin/hooks/useAdminUsers';
import {
  useSystemSettings,
  useUpdateSystemSettings,
} from '@/features/admin/hooks/useSystemSettings';

export default function SuperAdminPage() {
  useSetPageTitle('Super Admin Dashboard');
  const [activeTab, setActiveTab] = useState<'users' | 'subscriptions' | 'features' | 'settings'>(
    'users',
  );
  const [page, setPage] = useState(1);
  const [editUserDialog, setEditUserDialog] = useState(false);
  const [editSubscriptionDialog, setEditSubscriptionDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [editTier, setEditTier] = useState<SubscriptionTier>(SubscriptionTier.FREE);
  const [editRole, setEditRole] = useState('USER');
  const [featureFlagOverrides, setFeatureFlagOverrides] = useState<Record<string, boolean>>({});
  const [systemSettings, setSystemSettings] = useState<SystemSettings>({
    enableNewUserRegistrations: true,
    allowFreeTrial: true,
    enableEmailNotifications: true,
    maintenanceMode: false,
    freeTrialDays: 14,
    maxAccountsFree: 2,
    maxTransactionsFree: 50,
  });

  // Queries
  const { data: usersData, isLoading: usersLoading, error: usersError } = useAdminUsers(page);
  const { data: settingsData } = useSystemSettings();

  // Mutations
  const updateRoleMutation = useUpdateUserRole();
  const updateSubscriptionMutation = useUpdateSubscription();
  const suspendUserMutation = useSuspendUser();
  const updateSettingsMutation = useUpdateSystemSettings();

  // Load settings when available
  useEffect(() => {
    if (settingsData) {
      setSystemSettings({
        ...settingsData,
        ...settingsData.limits,
      });
    }
  }, [settingsData]);

  // Handlers
  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setEditRole(user.role);
    setEditUserDialog(true);
  };

  const handleEditSubscription = (user: User) => {
    setSelectedUser(user);
    setEditTier(user.subscriptionTier);
    setEditSubscriptionDialog(true);
  };

  const handleSaveUserRole = () => {
    if (!selectedUser) return;
    updateRoleMutation.mutate(
      { userId: selectedUser.id, role: editRole },
      { onSuccess: () => setEditUserDialog(false) },
    );
  };

  const handleSaveSubscription = () => {
    if (!selectedUser) return;
    updateSubscriptionMutation.mutate(
      {
        userId: selectedUser.id,
        tier: editTier,
        featureOverrides: featureFlagOverrides,
      },
      {
        onSuccess: () => {
          setEditSubscriptionDialog(false);
          setFeatureFlagOverrides({});
        },
      },
    );
  };

  const handleSuspendUser = (userId: string, suspend: boolean) => {
    const user = usersData?.users?.find((u: User) => u.id === userId);
    if (!user) return;

    const confirmed = window.confirm(
      suspend
        ? `Are you sure you want to suspend ${user.firstName} ${user.lastName}?`
        : `Are you sure you want to unsuspend ${user.firstName} ${user.lastName}?`,
    );

    if (!confirmed) return;
    suspendUserMutation.mutate({ userId, suspend });
  };

  const handleSaveSettings = () => {
    updateSettingsMutation.mutate({
      enableNewUserRegistrations: systemSettings.enableNewUserRegistrations,
      allowFreeTrial: systemSettings.allowFreeTrial,
      enableEmailNotifications: systemSettings.enableEmailNotifications,
      maintenanceMode: systemSettings.maintenanceMode,
      limits: {
        freeTrialDays: systemSettings.freeTrialDays,
        maxAccountsFree: systemSettings.maxAccountsFree,
        maxTransactionsFree: systemSettings.maxTransactionsFree,
      },
    });
  };

  const users = usersData?.data?.users || usersData?.users || [];
  const totalPages = usersData?.data?.pages || usersData?.pages || 1;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Super Admin</h1>
        <p className="text-sm text-gray-500 mt-0.5">Manage users and system settings</p>
      </div>

      {/* Error Banner */}
      {usersError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-sm font-medium text-red-900 mb-2">
            Failed to load users
          </p>
          <p className="text-sm text-red-700">
            {(usersError as any)?.response?.data?.message || (usersError as any)?.message || 'Unknown error'}
          </p>
          {(usersError as any)?.response?.status === 403 && (
            <p className="text-sm text-red-600 mt-2">
              Your account doesn't have admin permissions. Please contact a super admin to grant you access.
            </p>
          )}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {STATS.map((stat, i) => (
          <StatCard key={i} stat={stat} users={users} />
        ))}
      </div>

      {/* Tabs */}
      <div className="bg-white border border-gray-200 rounded-lg">
        <div className="border-b border-gray-200 px-4">
          <div className="flex gap-6 -mb-px">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 py-3 border-b-2 text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4">
          {activeTab === 'users' && (
            <UsersTab
              users={users}
              loading={usersLoading}
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
              onEditUser={handleEditUser}
              onEditSubscription={handleEditSubscription}
              onSuspendUser={handleSuspendUser}
            />
          )}

          {activeTab === 'subscriptions' && <SubscriptionsTab users={users} />}

          {activeTab === 'features' && <FeaturesTab />}

          {activeTab === 'settings' && (
            <SettingsTab
              settings={systemSettings}
              onSettingsChange={setSystemSettings}
              onSave={handleSaveSettings}
              saving={updateSettingsMutation.isPending}
            />
          )}
        </div>
      </div>

      {/* Dialogs */}
      <EditUserDialog
        isOpen={editUserDialog}
        user={selectedUser}
        role={editRole}
        onRoleChange={setEditRole}
        onClose={() => setEditUserDialog(false)}
        onSave={handleSaveUserRole}
        saving={updateRoleMutation.isPending}
      />

      <EditSubscriptionDialog
        isOpen={editSubscriptionDialog}
        user={selectedUser}
        tier={editTier}
        featureOverrides={featureFlagOverrides}
        onTierChange={setEditTier}
        onFeatureOverridesChange={setFeatureFlagOverrides}
        onClose={() => {
          setEditSubscriptionDialog(false);
          setFeatureFlagOverrides({});
        }}
        onSave={handleSaveSubscription}
        saving={updateSubscriptionMutation.isPending}
      />
    </div>
  );
}
