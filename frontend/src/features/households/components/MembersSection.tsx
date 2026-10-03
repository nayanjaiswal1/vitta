import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, QueryBoundary } from '@/design-system';
import { Badge } from '@/design-system';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useConfirm } from '@/hooks/useConfirm';
import {
  useMembers,
  useRemoveMember,
  useSuspendMember,
  useUnsuspendMember,
} from '../hooks/useHouseholds';
import { HouseholdRole } from '@/types/group.types';
import { Crown, User, Shield } from 'lucide-react';
import { ConfigDrivenMenu, MenuActionItem } from '@/components/shared/ConfigDrivenMenu';
import EditMemberRoleDialog from './EditMemberRoleDialog';
import {
  MemberActionType,
  getApplicableMemberActions,
  getActionConfig,
} from '../config/memberActionsConfig';

interface MembersSectionProps {
  householdId: string;
  isAdmin: boolean;
}

const ROLE_ICONS = {
  [HouseholdRole.OWNER]: Crown,
  [HouseholdRole.CO_ADMIN]: Shield,
  [HouseholdRole.ADULT_MEMBER]: User,
  [HouseholdRole.TEEN]: User,
  [HouseholdRole.CHILD]: User,
  [HouseholdRole.GUEST]: User,
};

const ROLE_COLORS = {
  [HouseholdRole.OWNER]: 'bg-warning/10 text-warning',
  [HouseholdRole.CO_ADMIN]: 'bg-primary/10 text-primary',
  [HouseholdRole.ADULT_MEMBER]: 'bg-muted text-muted-foreground',
  [HouseholdRole.TEEN]: 'bg-info/10 text-info',
  [HouseholdRole.CHILD]: 'bg-success/10 text-success',
  [HouseholdRole.GUEST]: 'bg-accent text-accent-foreground',
};

export default function MembersSection({ householdId, isAdmin }: MembersSectionProps) {
  const [roleEdit, setRoleEdit] = useState<{ id: string; role: HouseholdRole } | null>(null);
  const { confirmState, confirm, closeConfirm } = useConfirm();

  const { data: members, isLoading, isFetching, isError, refetch } = useMembers(householdId);
  const removeMutation = useRemoveMember(householdId);
  const suspendMutation = useSuspendMember(householdId);
  const unsuspendMutation = useUnsuspendMember(householdId);

  const runAction = (actionType: MemberActionType, memberId: string, role: HouseholdRole) => {
    switch (actionType) {
      case MemberActionType.CHANGE_ROLE:
        return setRoleEdit({ id: memberId, role });
      case MemberActionType.SUSPEND:
        return suspendMutation.mutateAsync({ memberId });
      case MemberActionType.UNSUSPEND:
        return unsuspendMutation.mutateAsync(memberId);
      case MemberActionType.REMOVE:
        return removeMutation.mutateAsync(memberId);
    }
  };

  const handleAction = (
    actionType: MemberActionType,
    memberId: string,
    isSuspended: boolean,
    role: HouseholdRole,
  ) => {
    const actionConfig = getActionConfig(actionType);
    if (actionConfig.isConditional && !actionConfig.condition?.(isSuspended)) return;

    if (!actionConfig.confirmRequired) {
      runAction(actionType, memberId, role);
      return;
    }
    confirm({
      title: actionConfig.confirmTitle ?? actionConfig.label,
      message: actionConfig.confirmMessage ?? '',
      confirmLabel: actionConfig.label,
      variant: 'danger',
      onConfirm: async () => {
        await runAction(actionType, memberId, role);
      },
    });
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Members</CardTitle>
        </CardHeader>
        <CardContent>
          <QueryBoundary
            isLoading={isLoading}
            isFetching={isFetching}
            isError={isError}
            data={members}
            onRetry={refetch}
            loadingMessage="Loading members..."
            errorTitle="Failed to load members"
            empty={{ icon: User, title: 'No members yet' }}
          >
            {(list) => (
              <div className="space-y-3">
                {list.map((member) => {
                  const RoleIcon = ROLE_ICONS[member.role];
                  const isOwner = member.role === HouseholdRole.OWNER;

                  return (
                    <div
                      key={member.id}
                      className="flex items-center justify-between p-3 rounded-lg border bg-card"
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <User className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">
                              {member.user?.firstName || member.user?.lastName
                                ? `${member.user.firstName} ${member.user.lastName}`.trim()
                                : member.user?.email}
                            </span>
                            {member.isSuspended && <Badge variant="destructive">Suspended</Badge>}
                          </div>
                          <div className="text-sm text-muted-foreground">{member.user?.email}</div>
                        </div>
                        <div
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${ROLE_COLORS[member.role]}`}
                        >
                          <RoleIcon className="h-3.5 w-3.5" />
                          {member.role.replace('_', ' ')}
                        </div>
                      </div>

                      {isAdmin &&
                        !isOwner &&
                        (() => {
                          const applicableActions = getApplicableMemberActions(member.isSuspended);
                          const menuActions: MenuActionItem[] = applicableActions.map(
                            (actionType, index) => {
                              const actionConfig = getActionConfig(actionType);
                              const isDestructive =
                                actionType === MemberActionType.REMOVE ||
                                actionType === MemberActionType.SUSPEND;

                              return {
                                id: actionType,
                                icon: actionConfig.icon,
                                label: actionConfig.label,
                                onClick: () =>
                                  handleAction(
                                    actionType,
                                    member.id,
                                    member.isSuspended,
                                    member.role,
                                  ),
                                className: isDestructive
                                  ? 'text-destructive focus:text-destructive focus:bg-destructive/10'
                                  : '',
                                separator: isDestructive && index > 0 ? 'before' : undefined,
                              };
                            },
                          );

                          return (
                            <ConfigDrivenMenu
                              label="Actions"
                              actions={menuActions}
                              triggerAriaLabel={`Actions for ${member.user?.firstName} ${member.user?.lastName}`}
                            />
                          );
                        })()}
                    </div>
                  );
                })}
              </div>
            )}
          </QueryBoundary>
        </CardContent>
      </Card>

      {roleEdit && (
        <EditMemberRoleDialog
          householdId={householdId}
          memberId={roleEdit.id}
          currentRole={roleEdit.role}
          open
          onOpenChange={(open) => !open && setRoleEdit(null)}
        />
      )}

      <ConfirmDialog
        {...confirmState}
        onClose={closeConfirm}
        isLoading={removeMutation.isPending || suspendMutation.isPending}
      />
    </>
  );
}
