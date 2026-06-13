/**
 * Member dropdown menu configuration
 * Centralizes member action definitions
 */

import { Shield, Ban, Play, UserX, LucideIcon } from 'lucide-react';

export interface MenuAction<T> {
  id: string;
  icon: LucideIcon;
  label: string;
  onClick: (data: T) => void;
  className?: string;
  separator?: 'before' | 'after';
}

export interface MenuConfig<T> {
  label: string;
  actions: MenuAction<T>[];
}

export interface MemberActionHandlers {
  onChangeRole: (memberId: string) => void;
  onSuspend: (memberId: string) => void;
  onUnsuspend: (memberId: string) => void;
  onRemove: (memberId: string) => void;
}

/**
 * Member actions configuration for dropdown menu
 * Used by ConfigDrivenMenu to render dropdown items
 */
export const createMemberMenuConfig = (
  memberId: string,
  isSuspended: boolean,
  handlers: MemberActionHandlers,
): MenuConfig<string> => {
  return {
    label: 'Actions',
    actions: [
      {
        id: 'change-role',
        icon: Shield,
        label: 'Change Role',
        onClick: () => handlers.onChangeRole(memberId),
      },
      {
        id: isSuspended ? 'unsuspend' : 'suspend',
        icon: isSuspended ? Play : Ban,
        label: isSuspended ? 'Unsuspend' : 'Suspend',
        onClick: () => {
          if (isSuspended) {
            handlers.onUnsuspend(memberId);
          } else {
            handlers.onSuspend(memberId);
          }
        },
      },
      {
        id: 'remove',
        icon: UserX,
        label: 'Remove',
        onClick: () => handlers.onRemove(memberId),
        className: 'text-destructive focus:text-destructive focus:bg-destructive/10',
        separator: 'before',
      },
    ],
  };
};
