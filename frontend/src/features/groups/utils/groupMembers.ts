import { useEffect } from 'react';
import { useBreadcrumbContext } from '@/context/BreadcrumbContext';
import { GROUP_TYPE } from '../config/groupFormConfig';

export const PEOPLE_AND_GROUPS_LABEL = 'Money & People';

interface LedgerMember {
  id: string;
  userId?: string | null;
  displayName?: string | null;
  user?: { firstName?: string; lastName?: string } | null;
  balance?: number | string;
}

export const memberName = (member?: LedgerMember | null): string =>
  member?.displayName ||
  [member?.user?.firstName, member?.user?.lastName].filter(Boolean).join(' ') ||
  'Someone';

export const isPersonGroup = (group?: { type?: string }) => group?.type === GROUP_TYPE.ONE_TO_ONE;

export const findMyMember = <T extends LedgerMember>(members: T[] | undefined, userId?: string) =>
  members?.find((m) => m.userId === userId);

/** Positive = you are owed, negative = you owe. */
export const myBalance = (members: LedgerMember[] | undefined, userId?: string) =>
  Number(findMyMember(members, userId)?.balance ?? 0);

/** "Rahul owes you ₹500" for a person, "You are owed ₹500" for a group; "Settled up" at zero. */
export function balanceText(
  balance: number,
  format: (amount: number) => string,
  personName?: string,
): string {
  if (Math.abs(balance) < 0.005) return 'Settled up';
  const amount = format(Math.abs(balance));
  if (balance > 0)
    return personName ? `${personName} owes you ${amount}` : `You are owed ${amount}`;
  return personName ? `You owe ${personName} ${amount}` : `You owe ${amount}`;
}

export const balanceTone = (balance: number) =>
  Math.abs(balance) < 0.005
    ? { bg: 'bg-muted', text: 'text-muted-foreground' }
    : balance > 0
      ? { bg: 'bg-success/10', text: 'text-success' }
      : { bg: 'bg-destructive/10', text: 'text-destructive' };

/** Breadcrumb reads "Money & People" rather than the internal "Shared Finance > Groups" path. */
export function useSharedFinanceBreadcrumb() {
  const { setLabel, clearLabel } = useBreadcrumbContext();
  useEffect(() => {
    setLabel('/shared-finance', '');
    setLabel('/shared-finance/groups', PEOPLE_AND_GROUPS_LABEL);
    return () => {
      clearLabel('/shared-finance');
      clearLabel('/shared-finance/groups');
    };
  }, [setLabel, clearLabel]);
}
