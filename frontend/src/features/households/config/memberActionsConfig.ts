import { LucideIcon, Shield, Play, Ban, UserX } from 'lucide-react';

export enum MemberActionType {
  CHANGE_ROLE = 'changeRole',
  SUSPEND = 'suspend',
  UNSUSPEND = 'unsuspend',
  REMOVE = 'remove',
}

export interface MemberAction {
  id: MemberActionType;
  label: string;
  icon: LucideIcon;
  isDangerous?: boolean;
  isConditional?: boolean;
  condition?: (isSuspended: boolean) => boolean;
  confirmRequired?: boolean;
  confirmTitle?: string;
  confirmMessage?: string;
}

export const MEMBER_ACTIONS_CONFIG: Record<MemberActionType, MemberAction> = {
  [MemberActionType.CHANGE_ROLE]: {
    id: MemberActionType.CHANGE_ROLE,
    label: 'Change Role',
    icon: Shield,
    isDangerous: false,
    confirmRequired: false,
  },
  [MemberActionType.SUSPEND]: {
    id: MemberActionType.SUSPEND,
    label: 'Suspend',
    icon: Ban,
    isDangerous: true,
    isConditional: true,
    condition: (isSuspended) => !isSuspended,
    confirmRequired: true,
    confirmTitle: 'Suspend Member',
    confirmMessage:
      'Are you sure you want to suspend this member? They will lose access to household features.',
  },
  [MemberActionType.UNSUSPEND]: {
    id: MemberActionType.UNSUSPEND,
    label: 'Unsuspend',
    icon: Play,
    isDangerous: false,
    isConditional: true,
    condition: (isSuspended) => isSuspended,
    confirmRequired: false,
  },
  [MemberActionType.REMOVE]: {
    id: MemberActionType.REMOVE,
    label: 'Remove',
    icon: UserX,
    isDangerous: true,
    confirmRequired: true,
    confirmTitle: 'Remove Member',
    confirmMessage:
      'Are you sure you want to remove this member from the household? This action cannot be undone.',
  },
};

/**
 * Get applicable actions for a member
 * @param isSuspended Whether the member is suspended
 * @returns Array of applicable actions
 */
export function getApplicableMemberActions(isSuspended: boolean): MemberActionType[] {
  return Object.values(MemberActionType).filter((actionType) => {
    const action = MEMBER_ACTIONS_CONFIG[actionType];
    if (!action.isConditional) {
      return true;
    }
    return action.condition?.(isSuspended) ?? true;
  });
}

/**
 * Get action config by type
 * @param actionType The action type
 * @returns The action configuration
 */
export function getActionConfig(actionType: MemberActionType): MemberAction {
  return MEMBER_ACTIONS_CONFIG[actionType];
}

/**
 * Get actions that require confirmation
 * @returns Array of action types that require confirmation
 */
export function getConfirmationRequiredActions(): MemberActionType[] {
  return Object.values(MemberActionType).filter(
    (actionType) => MEMBER_ACTIONS_CONFIG[actionType].confirmRequired,
  );
}
