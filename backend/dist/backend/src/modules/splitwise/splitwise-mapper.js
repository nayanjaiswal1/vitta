"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mapSplitwiseGroupToLedgerGroupInput = mapSplitwiseGroupToLedgerGroupInput;
exports.mapSplitwiseFriendToLedgerGroupInput = mapSplitwiseFriendToLedgerGroupInput;
exports.splitwiseUserDisplayName = splitwiseUserDisplayName;
exports.mapSplitwiseUserToMemberInput = mapSplitwiseUserToMemberInput;
exports.mapSplitwiseExpense = mapSplitwiseExpense;
const entities_1 = require("../../database/entities");
function mapSplitwiseGroupToLedgerGroupInput(group, ownerUserId) {
    return {
        name: group.name,
        type: entities_1.LedgerGroupType.GROUP,
        ownerUserId,
        participantCount: Math.max(2, group.members.length),
        currency: 'USD',
        splitwiseId: String(group.id),
    };
}
function mapSplitwiseFriendToLedgerGroupInput(friend, ownerUserId) {
    return {
        name: splitwiseUserDisplayName(friend),
        type: entities_1.LedgerGroupType.ONE_TO_ONE,
        ownerUserId,
        participantCount: 2,
        currency: 'USD',
        splitwiseId: String(friend.id),
    };
}
function splitwiseUserDisplayName(user) {
    return `${user.first_name} ${user.last_name || ''}`.trim() || `Splitwise user ${user.id}`;
}
function mapSplitwiseUserToMemberInput(swUser, linkedUserId) {
    return {
        splitwiseId: String(swUser.id),
        userId: linkedUserId,
        displayName: linkedUserId ? null : splitwiseUserDisplayName(swUser),
        externalEmail: linkedUserId ? null : swUser.email || null,
    };
}
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
function mapSplitwiseExpense(expense, memberIdBySplitwiseUserId, categoryIdByLowerName) {
    if (expense.deleted_at) {
        return {
            splitwiseId: String(expense.id),
            deleted: true,
            kind: entities_1.LedgerEntryKind.EXPENSE,
            description: '',
            currency: expense.currency_code,
            date: new Date(expense.date),
            categoryId: null,
            notes: null,
            entries: [],
        };
    }
    const resolveMember = (splitwiseUserId) => {
        const memberId = memberIdBySplitwiseUserId.get(String(splitwiseUserId));
        if (!memberId) {
            throw new Error(`Splitwise expense ${expense.id} references unsynced user ${splitwiseUserId}`);
        }
        return memberId;
    };
    const categoryId = expense.category
        ? (categoryIdByLowerName.get(expense.category.name.toLowerCase()) ?? null)
        : null;
    const base = {
        splitwiseId: String(expense.id),
        deleted: false,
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
            kind: entities_1.LedgerEntryKind.SETTLEMENT,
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
    const entries = payers.map((payer) => {
        const paidShare = round2(Number(payer.paid_share));
        const factor = paidShare / cost;
        const rawSplits = expense.users
            .map((u) => ({
            memberId: resolveMember(u.user_id),
            shareAmount: round2(Number(u.owed_share) * factor),
        }))
            .filter((s) => s.shareAmount > 0);
        const splits = rawSplits.length > 0
            ? rawSplits
            : [{ memberId: resolveMember(payer.user_id), shareAmount: paidShare }];
        const sum = round2(splits.reduce((total, s) => total + s.shareAmount, 0));
        const remainder = round2(paidShare - sum);
        if (remainder !== 0) {
            const largest = splits.reduce((max, s) => (s.shareAmount > max.shareAmount ? s : max));
            largest.shareAmount = round2(largest.shareAmount + remainder);
        }
        return { paidByMemberId: resolveMember(payer.user_id), amount: paidShare, splits };
    });
    return { ...base, kind: entities_1.LedgerEntryKind.EXPENSE, entries };
}
//# sourceMappingURL=splitwise-mapper.js.map