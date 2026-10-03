import { useEffect, useState } from 'react';
import { Users, CreditCard, ListChecks, Settings2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/design-system';
import { PageHeader } from '@/components/ui/PageHeader';
import { useUrlTab } from '@hooks/useUrlTab';
import { UsersTab } from '../components/UsersTab';
import { SubscriptionsTab } from '../components/SubscriptionsTab';
import { FeaturesTab } from '../components/FeaturesTab';
import { SettingsTab } from '../components/SettingsTab';
import { EditUserDialog } from '../components/EditUserDialog';
import { EditSubscriptionDialog } from '../components/EditSubscriptionDialog';
import {
  useAdminUsers,
  useUpdateUserRole,
  useUpdateSubscription,
  useSuspendUser,
} from '../hooks/useAdminUsers';
import { useSystemSettings, useUpdateSystemSettings } from '../hooks/useSystemSettings';
import { SubscriptionTier } from '@/types/settings.types';
import type { AdminUser } from '@/types/auth.types';

const TABS = ['users', 'subscriptions', 'features', 'settings'] as const;

export default function SuperAdminPage() {
  const [tab, setTab] = useUrlTab(TABS);
  const [page, setPage] = useState(1);
  const usersQuery = useAdminUsers(page);
  const settingsQuery = useSystemSettings();

  const updateRole = useUpdateUserRole();
  const updateSubscription = useUpdateSubscription();
  const suspendUser = useSuspendUser();
  const updateSettings = useUpdateSystemSettings();

  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [roleDraft, setRoleDraft] = useState('');
  const [subscriptionUser, setSubscriptionUser] = useState<AdminUser | null>(null);
  const [tierDraft, setTierDraft] = useState<SubscriptionTier>(SubscriptionTier.FREE);
  const [overridesDraft, setOverridesDraft] = useState<Record<string, boolean>>({});
  const [settingsDraft, setSettingsDraft] = useState<any>(null);

  useEffect(() => {
    if (settingsQuery.data && settingsDraft === null) {
      setSettingsDraft(settingsQuery.data);
    }
  }, [settingsQuery.data, settingsDraft]);

  const users: AdminUser[] = usersQuery.data?.users ?? [];
  const totalPages = usersQuery.data?.pages ?? 0;

  const handleEditUser = (user: AdminUser) => {
    setEditingUser(user);
    setRoleDraft(user.role ?? '');
  };

  const handleSaveRole = () => {
    if (!editingUser) return;
    updateRole.mutate({ userId: editingUser.id, role: roleDraft });
    setEditingUser(null);
  };

  const handleEditSubscription = (user: AdminUser) => {
    setSubscriptionUser(user);
    setTierDraft((user.subscriptionTier as SubscriptionTier) ?? SubscriptionTier.FREE);
    setOverridesDraft({});
  };

  const handleSaveSubscription = () => {
    if (!subscriptionUser) return;
    updateSubscription.mutate({
      userId: subscriptionUser.id,
      tier: tierDraft,
      featureOverrides: overridesDraft,
    });
    setSubscriptionUser(null);
  };

  const handleSaveSettings = () => {
    if (!settingsDraft) return;
    updateSettings.mutate(settingsDraft);
  };

  return (
    <div className="space-y-6">
      <PageHeader description="Manage users, subscriptions, features, and system settings." />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="users">
            <Users className="mr-2 h-4 w-4" />
            Users
          </TabsTrigger>
          <TabsTrigger value="subscriptions">
            <CreditCard className="mr-2 h-4 w-4" />
            Subscriptions
          </TabsTrigger>
          <TabsTrigger value="features">
            <ListChecks className="mr-2 h-4 w-4" />
            Features
          </TabsTrigger>
          <TabsTrigger value="settings">
            <Settings2 className="mr-2 h-4 w-4" />
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <UsersTab
            users={users}
            loading={usersQuery.isLoading}
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
            onEditUser={handleEditUser}
            onEditSubscription={handleEditSubscription}
            onSuspendUser={(userId, suspend) => suspendUser.mutate({ userId, suspend })}
          />
        </TabsContent>

        <TabsContent value="subscriptions">
          <SubscriptionsTab users={users} />
        </TabsContent>

        <TabsContent value="features">
          <FeaturesTab />
        </TabsContent>

        <TabsContent value="settings">
          {settingsDraft ? (
            <SettingsTab
              settings={settingsDraft}
              onSettingsChange={setSettingsDraft}
              onSave={handleSaveSettings}
              saving={updateSettings.isPending}
            />
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {settingsQuery.isLoading ? 'Loading settings...' : 'Failed to load settings.'}
            </p>
          )}
        </TabsContent>
      </Tabs>

      <EditUserDialog
        isOpen={editingUser !== null}
        user={editingUser}
        role={roleDraft}
        onRoleChange={setRoleDraft}
        onClose={() => setEditingUser(null)}
        onSave={handleSaveRole}
        saving={updateRole.isPending}
      />

      <EditSubscriptionDialog
        isOpen={subscriptionUser !== null}
        user={subscriptionUser}
        tier={tierDraft}
        featureOverrides={overridesDraft}
        onTierChange={setTierDraft}
        onFeatureOverridesChange={setOverridesDraft}
        onClose={() => setSubscriptionUser(null)}
        onSave={handleSaveSubscription}
        saving={updateSubscription.isPending}
      />
    </div>
  );
}
