import { LedgerEntryKind, LedgerGroupType } from '@database/entities';
import {
  SplitwiseExpense,
  SplitwiseFriend,
  SplitwiseGroup,
  SplitwiseUser,
} from './splitwise.client';

/** Pure mapping functions: Splitwise API shapes -> FMS entity input shapes. No I/O here. */

export interface LedgerGroupInput {
  name: string;
  type: LedgerGroupType;
  ownerUserId: string;
  participantCount: number;
  currency: string;
  splitwiseId: string;
}

export function mapSplitwiseGroupToLedgerGroupInput(
  group: SplitwiseGroup,
  ownerUserId: string,
): LedgerGroupInput {
  return {
    name: group.name,
    type: LedgerGroupType.GROUP,
    ownerUserId,
    // The CHECK constraint on ledger_groups requires >= 2 for non one-to-one groups.
    participantCount: Math.max(2, group.members.length),
    currency: 'USD',
    splitwiseId: String(group.id),
  };
}

/**
 * Friend-only ("non-group") Splitwise expenses carry group_id 0/null, so there is no
 * Splitwise group id to key a LedgerGroup on. We use the friend's Splitwise *user* id
 * instead, stored in the same splitwise_id column — Splitwise group ids and user ids are
 * different id spaces so this stays a safe, stable, idempotent key per Phase 1 scope.
 */
export function mapSplitwiseFriendToLedgerGroupInput(
  friend: SplitwiseFriend,
  ownerUserId: string,
): LedgerGroupInput {
  return {
    name: splitwiseUserDisplayName(friend),
    type: LedgerGroupType.ONE_TO_ONE,
    ownerUserId,
    participantCount: 2,
    currency: 'USD',
    splitwiseId: String(friend.id),
  };
}

export function splitwiseUserDisplayName(user: SplitwiseUser): string {
  return `${user.first_name} ${user.last_name || ''}`.trim() || `Splitwise user ${user.id}`;
}

export interface LedgerMemberInput {
  splitwiseId: string;
  userId: string | null;
  displayName: string | null;
  externalEmail: string | null;
}

/**
 * `linkedUserId` is the FMS user id to attach when this Splitwise user is either the
 * connecting user themselves (matched by Splitwise user id) or an FMS user found by
 * case-insensitive email match. Otherwise the member is external (display name + email only).
 */
export function mapSplitwiseUserToMemberInput(
  swUser: SplitwiseUser,
  linkedUserId: string | null,
): LedgerMemberInput {
  return {
    splitwiseId: String(swUser.id),
    userId: linkedUserId,
    displayName: linkedUserId ? null : splitwiseUserDisplayName(swUser),
    externalEmail: linkedUserId ? null : swUser.email || null,
  };
}

export interface MappedEntrySplit {
  memberId: string;
  shareAmount: number;
}

export interface MappedEntry {
  paidByMemberId: string;
  amount: number;
  splits: MappedEntrySplit[];
}

// A plain flat shape (not a discriminated union) on purpose: this backend compiles with
// strictNullChecks off, under which discriminated-union narrowing on a boolean literal is
// unreliable. `entries` is always an array (empty when deleted) so callers never need to
// narrow — they just check `.deleted` and return early.
export interface MappedExpense {
  splitwiseId: string;
  deleted: boolean;
  kind: LedgerEntryKind;
  description: string;
  currency: string;
  date: Date;
  categoryId: string | null;
  notes: string | null;
  entries: MappedEntry[];
}

const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Maps one Splitwise expense/payment to one or more LedgerEntry inputs.
 *
 * - `payment: true` -> a single SETTLEMENT entry: paidByMemberId is the receiver (owed_share
 *   > 0, matching this app's settleUp convention where the payee is recorded as the payer of
 *   the settlement entry), with one split for the person who actually paid cash.
 * - A multi-payer expense is split into one EXPENSE entry per payer, each carrying the same
 *   splitwiseId (uniqueness is on (splitwiseId, paidByMemberId), see ledger-entry.entity.ts):
 *   each payer's entry amount is their paid_share, and each participant's owed_share is
 *   prorated by paid_share/cost, rounded to 2dp with the rounding remainder folded onto the
 *   largest split so the entry's splits always sum exactly to its amount.
 *
 * Throws a plain Error (caller should catch per-expense) if a participant can't be resolved
 * to a synced LedgerGroupMember — that means members weren't synced yet for this group.
 */
export function mapSplitwiseExpense(
  expense: SplitwiseExpense,
  memberIdBySplitwiseUserId: Map<string, string>,
  categoryIdByLowerName: Map<string, string>,
): MappedExpense {
  if (expense.deleted_at) {
    return {
      splitwiseId: String(expense.id),
      deleted: true,
      kind: LedgerEntryKind.EXPENSE,
      description: '',
      currency: expense.currency_code,
      date: new Date(expense.date),
      categoryId: null,
      notes: null,
      entries: [],
    };
  }

  const resolveMember = (splitwiseUserId: number): string => {
    const memberId = memberIdBySplitwiseUserId.get(String(splitwiseUserId));
    if (!memberId) {
      throw new Error(
        `Splitwise expense ${expense.id} references unsynced user ${splitwiseUserId}`,
      );
    }
    return memberId;
  };

  const categoryId = expense.category
    ? (categoryIdByLowerName.get(expense.category.name.toLowerCase()) ?? null)
    : null;

  const base = {
    splitwiseId: String(expense.id),
    deleted: false as const,
    description: expense.description || (expense.payment ? 'Settlement' : 'Expense'),
    currency: expense.currency_code,
    date: new Date(expense.date),
    categoryId,
    notes: expense.details || null,
  };

  if (expense.payment) {
    const payer = expense.users.find((u) => Number(u.paid_share) > 0);
    const payee = expense.users.find((u) => Number(u.owed_share) > 0);
    if (!payer || !payee) {
      throw new Error(`Splitwise payment ${expense.id} has an unexpected share shape`);
    }
    const amount = round2(Number(expense.cost));
    return {
      ...base,
      kind: LedgerEntryKind.SETTLEMENT,
      entries: [
        {
          paidByMemberId: resolveMember(payee.user_id),
          amount,
          splits: [{ memberId: resolveMember(payer.user_id), shareAmount: amount }],
        },
      ],
    };
  }

  const payers = expense.users.filter((u) => Number(u.paid_share) > 0);
  if (payers.length === 0) {
    throw new Error(`Splitwise expense ${expense.id} has no payer`);
  }
  const cost = Number(expense.cost);

  const entries: MappedEntry[] = payers.map((payer) => {
    const paidShare = round2(Number(payer.paid_share));
    const factor = paidShare / cost;

    const rawSplits = expense.users
      .map((u) => ({
        memberId: resolveMember(u.user_id),
        shareAmount: round2(Number(u.owed_share) * factor),
      }))
      .filter((s) => s.shareAmount > 0);

    const splits =
      rawSplits.length > 0
        ? rawSplits
        : [{ memberId: resolveMember(payer.user_id), shareAmount: paidShare }];

    // Fold any rounding remainder onto the largest split so this entry's splits sum exactly
    // to its amount (required by the app's own split-sum validation elsewhere).
    const sum = round2(splits.reduce((total, s) => total + s.shareAmount, 0));
    const remainder = round2(paidShare - sum);
    if (remainder !== 0) {
      const largest = splits.reduce((max, s) => (s.shareAmount > max.shareAmount ? s : max));
      largest.shareAmount = round2(largest.shareAmount + remainder);
    }

    return { paidByMemberId: resolveMember(payer.user_id), amount: paidShare, splits };
  });

  return { ...base, kind: LedgerEntryKind.EXPENSE, entries };
}
