import { BadRequestException, Injectable } from '@nestjs/common';
import { TransactionScope } from './dto/transaction.dto';

type SplitMethod = 'equal' | 'exact' | 'percentage' | 'shares';
type ParticipantKind = 'user' | 'contact' | 'ad_hoc';

interface CollaborationParticipantInput {
  id?: string;
  kind?: ParticipantKind;
  userId?: string | null;
  contactId?: string | null;
  displayName?: string;
  isOwner?: boolean;
  isPayer?: boolean;
  paidAmount?: number;
  owedAmount?: number;
  netBalance?: number;
  shareValue?: number;
  protectedFields?: string[];
}

interface SettlementRecordInput {
  id?: string;
  fromParticipantId: string;
  toParticipantId: string;
  amount: number;
  currency?: string | null;
  note?: string | null;
  recordedByUserId?: string | null;
  recordedAt?: string;
}

interface LedgerEntryInput {
  payerParticipantId: string;
  amount: number;
  owedAmounts: Record<string, number>;
}

interface CollaborationInput {
  contextType?: 'shared' | 'group' | 'family' | 'lend' | 'borrow';
  contextId?: string | null;
  payerParticipantId?: string | null;
  splitMethod?: SplitMethod;
  participants?: CollaborationParticipantInput[];
  totals?: {
    paid?: number;
    owed?: number;
    outstanding?: number;
  };
  settlementRecords?: SettlementRecordInput[];
  balanceSummary?: unknown;
  settlementSuggestions?: unknown;
}

@Injectable()
export class TransactionCollaborationService {
  private readonly epsilon = 0.01;

  summarizeLedger(options: {
    participants: CollaborationParticipantInput[];
    entries: LedgerEntryInput[];
    settlementRecords?: SettlementRecordInput[];
    currency?: string | null;
  }) {
    const participants = this.normalizeParticipants(options.participants || [], '', null);

    if (participants.length === 0) {
      return {
        participants: [],
        balanceSummary: {
          participants: [],
          totalOutstanding: 0,
          totalReceivable: 0,
          totalPayable: 0,
          settlementCount: 0,
          isSettled: true,
        },
        settlementRecords: [],
        settlementSuggestions: [],
      };
    }

    const paidAmounts = participants.reduce<Record<string, number>>((accumulator, participant) => {
      accumulator[participant.id] = 0;
      return accumulator;
    }, {});
    const owedAmounts = participants.reduce<Record<string, number>>((accumulator, participant) => {
      accumulator[participant.id] = 0;
      return accumulator;
    }, {});
    const participantIds = new Set(participants.map((participant) => participant.id));

    options.entries.forEach((entry) => {
      const amount = this.roundCurrency(Number(entry.amount || 0));
      if (amount <= 0) {
        throw new BadRequestException('Ledger entry amount must be greater than 0');
      }
      if (!participantIds.has(entry.payerParticipantId)) {
        throw new BadRequestException('Ledger entry payer must belong to the participant set');
      }

      const entryOwedTotal = Object.entries(entry.owedAmounts || {}).reduce(
        (sum, [participantId, owedAmount]) => {
          if (!participantIds.has(participantId)) {
            throw new BadRequestException(
              'Ledger entry participant must belong to the participant set',
            );
          }

          const normalizedOwedAmount = this.roundCurrency(Number(owedAmount || 0));
          if (normalizedOwedAmount < 0) {
            throw new BadRequestException('Ledger entry owed amounts must not be negative');
          }

          owedAmounts[participantId] = this.roundCurrency(
            (owedAmounts[participantId] || 0) + normalizedOwedAmount,
          );
          return sum + normalizedOwedAmount;
        },
        0,
      );

      if (!this.approxEqual(entryOwedTotal, amount)) {
        throw new BadRequestException('Ledger entry owed amounts must equal the ledger amount');
      }

      paidAmounts[entry.payerParticipantId] = this.roundCurrency(
        (paidAmounts[entry.payerParticipantId] || 0) + amount,
      );
    });

    const balanceParticipants = participants.map((participant) => ({
      ...participant,
      isPayer: (paidAmounts[participant.id] || 0) > this.epsilon,
      paidAmount: this.roundCurrency(paidAmounts[participant.id] || 0),
      owedAmount: this.roundCurrency(owedAmounts[participant.id] || 0),
      netBalance: this.roundCurrency(
        (paidAmounts[participant.id] || 0) - (owedAmounts[participant.id] || 0),
      ),
    }));

    const settlementRecords = (options.settlementRecords || []).map((record, index) =>
      this.normalizeSettlementRecord(record, index, options.currency),
    );
    const balanceSummary = this.computeBalanceSummary(balanceParticipants, settlementRecords);

    return {
      participants: balanceParticipants,
      balanceSummary: {
        participants: balanceSummary.participants,
        totalOutstanding: balanceSummary.totalOutstanding,
        totalReceivable: balanceSummary.totalReceivable,
        totalPayable: balanceSummary.totalPayable,
        settlementCount: settlementRecords.length,
        isSettled: balanceSummary.isSettled,
      },
      settlementRecords,
      settlementSuggestions: this.computeSettlementSuggestions(
        balanceSummary.effectiveBalances,
        options.currency,
      ),
    };
  }

  normalizeCollaboration(
    collaboration: CollaborationInput | null | undefined,
    options: {
      amount: number;
      scope: TransactionScope;
      ownerUserId: string;
      currency?: string | null;
    },
  ) {
    if (!collaboration) {
      return null;
    }

    const amount = Number(options.amount || 0);
    if (amount <= 0) {
      throw new BadRequestException('Collaborative transaction amount must be greater than 0');
    }

    const participants = this.normalizeParticipants(
      collaboration.participants || [],
      options.ownerUserId,
      collaboration.payerParticipantId || null,
    );

    if (participants.length === 0) {
      throw new BadRequestException('Collaborative transactions require at least one participant');
    }

    const splitMethod = collaboration.splitMethod || 'equal';
    const contextType = this.deriveContextType(collaboration.contextType, options.scope);
    const payerParticipantId =
      collaboration.payerParticipantId || this.resolvePayerParticipantId(participants);

    const paidAmounts = this.computePaidAmounts(participants, amount, payerParticipantId);
    const owedAmounts = this.computeOwedAmounts(participants, amount, splitMethod);

    const balanceParticipants = participants.map((participant) => {
      const paidAmount = this.roundCurrency(paidAmounts[participant.id] || 0);
      const owedAmount = this.roundCurrency(owedAmounts[participant.id] || 0);
      return {
        ...participant,
        isPayer: participant.id === payerParticipantId || paidAmount > this.epsilon,
        paidAmount,
        owedAmount,
        netBalance: this.roundCurrency(paidAmount - owedAmount),
      };
    });

    const settlementRecords = (collaboration.settlementRecords || []).map((record, index) =>
      this.normalizeSettlementRecord(record, index, options.currency),
    );

    const balanceSummary = this.computeBalanceSummary(balanceParticipants, settlementRecords);
    const settlementSuggestions = this.computeSettlementSuggestions(
      balanceSummary.effectiveBalances,
      options.currency,
    );

    return {
      contextType,
      contextId: collaboration.contextId || null,
      payerParticipantId,
      splitMethod,
      participants: balanceParticipants,
      totals: {
        paid: this.roundCurrency(
          balanceParticipants.reduce((sum, participant) => sum + participant.paidAmount, 0),
        ),
        owed: this.roundCurrency(
          balanceParticipants.reduce((sum, participant) => sum + participant.owedAmount, 0),
        ),
        outstanding: balanceSummary.totalOutstanding,
      },
      balanceSummary: {
        participants: balanceSummary.participants,
        totalOutstanding: balanceSummary.totalOutstanding,
        totalReceivable: balanceSummary.totalReceivable,
        totalPayable: balanceSummary.totalPayable,
        settlementCount: settlementRecords.length,
        isSettled: balanceSummary.isSettled,
      },
      settlementRecords,
      settlementSuggestions,
    };
  }

  appendSettlementRecord(
    collaboration: CollaborationInput | null | undefined,
    settlementRecord: SettlementRecordInput,
    options: {
      amount: number;
      scope: TransactionScope;
      ownerUserId: string;
      currency?: string | null;
    },
  ) {
    if (!collaboration) {
      throw new BadRequestException('Transaction is not collaborative');
    }

    const normalized = this.normalizeCollaboration(collaboration, options);
    const participantIds = new Set(normalized?.participants.map((participant) => participant.id));
    if (
      !participantIds.has(settlementRecord.fromParticipantId) ||
      !participantIds.has(settlementRecord.toParticipantId)
    ) {
      throw new BadRequestException('Settlement participants must belong to the transaction');
    }

    const nextCollaboration = {
      ...collaboration,
      settlementRecords: [...(normalized?.settlementRecords || []), settlementRecord],
    };

    return this.normalizeCollaboration(nextCollaboration, options);
  }

  private normalizeParticipants(
    participants: CollaborationParticipantInput[],
    ownerUserId: string,
    payerParticipantId: string | null,
  ) {
    return participants.map((participant, index) => {
      const participantId = participant.id || `participant-${index + 1}`;
      const kind = participant.kind || (participant.userId ? 'user' : 'ad_hoc');
      const displayName =
        participant.displayName ||
        (participant.userId === ownerUserId
          ? 'You'
          : participant.userId || participant.contactId || participantId);
      const isOwner = participant.isOwner ?? participant.userId === ownerUserId;
      const protectedFields = Array.isArray(participant.protectedFields)
        ? Array.from(new Set(participant.protectedFields))
        : [];

      if (isOwner) {
        protectedFields.push('paidAmount');
      }

      return {
        id: participantId,
        kind,
        userId: participant.userId || null,
        contactId: participant.contactId || null,
        displayName,
        isOwner,
        isPayer: participant.isPayer || participantId === payerParticipantId,
        shareValue:
          participant.shareValue !== undefined ? Number(participant.shareValue) : undefined,
        protectedFields: Array.from(new Set(protectedFields)),
      };
    });
  }

  private deriveContextType(
    explicitContextType: CollaborationInput['contextType'],
    scope: TransactionScope,
  ) {
    if (explicitContextType) {
      return explicitContextType;
    }

    if (
      scope === TransactionScope.SHARED ||
      scope === TransactionScope.GROUP ||
      scope === TransactionScope.FAMILY ||
      scope === TransactionScope.LEND ||
      scope === TransactionScope.BORROW
    ) {
      return scope;
    }

    throw new BadRequestException('Unsupported collaboration scope');
  }

  private resolvePayerParticipantId(participants: Array<{ id: string; isOwner?: boolean }>) {
    return participants.find((participant) => participant.isOwner)?.id || participants[0]?.id;
  }

  private computePaidAmounts(
    participants: CollaborationParticipantInput[],
    amount: number,
    payerParticipantId: string,
  ) {
    const explicitPaid = participants.reduce(
      (sum, participant) => sum + Number(participant.paidAmount || 0),
      0,
    );

    if (explicitPaid <= this.epsilon) {
      return {
        [payerParticipantId]: amount,
      };
    }

    if (!this.approxEqual(explicitPaid, amount)) {
      throw new BadRequestException('Participant paid amounts must equal the transaction amount');
    }

    return participants.reduce<Record<string, number>>((accumulator, participant) => {
      accumulator[participant.id || ''] = Number(participant.paidAmount || 0);
      return accumulator;
    }, {});
  }

  private computeOwedAmounts(
    participants: CollaborationParticipantInput[],
    amount: number,
    splitMethod: SplitMethod,
  ) {
    if (splitMethod === 'equal') {
      return this.computeEqualOwedAmounts(participants, amount);
    }

    if (splitMethod === 'exact') {
      return this.computeExactOwedAmounts(participants, amount);
    }

    if (splitMethod === 'percentage') {
      return this.computePercentageOwedAmounts(participants, amount);
    }

    return this.computeSharesOwedAmounts(participants, amount);
  }

  private computeEqualOwedAmounts(participants: CollaborationParticipantInput[], amount: number) {
    const beneficiaryCount = participants.length;
    if (beneficiaryCount === 0) {
      throw new BadRequestException('Equal split requires participants');
    }

    const equalShare = this.roundCurrency(amount / beneficiaryCount);
    let remainder = this.roundCurrency(amount - equalShare * beneficiaryCount);

    return participants.reduce<Record<string, number>>((accumulator, participant, index) => {
      const adjustment = index === beneficiaryCount - 1 ? remainder : 0;
      accumulator[participant.id || ''] = this.roundCurrency(equalShare + adjustment);
      remainder = this.roundCurrency(remainder - adjustment);
      return accumulator;
    }, {});
  }

  private computeExactOwedAmounts(participants: CollaborationParticipantInput[], amount: number) {
    const total = participants.reduce(
      (sum, participant) => sum + Number(participant.owedAmount || 0),
      0,
    );
    if (!this.approxEqual(total, amount)) {
      throw new BadRequestException('Exact split amounts must equal the transaction amount');
    }

    return participants.reduce<Record<string, number>>((accumulator, participant) => {
      accumulator[participant.id || ''] = this.roundCurrency(Number(participant.owedAmount || 0));
      return accumulator;
    }, {});
  }

  private computePercentageOwedAmounts(
    participants: CollaborationParticipantInput[],
    amount: number,
  ) {
    const percentageTotal = participants.reduce(
      (sum, participant) =>
        sum +
        Number(
          participant.shareValue !== undefined
            ? participant.shareValue
            : participant.owedAmount || 0,
        ),
      0,
    );

    if (!this.approxEqual(percentageTotal, 100)) {
      throw new BadRequestException('Percentage splits must total 100');
    }

    return participants.reduce<Record<string, number>>((accumulator, participant, index) => {
      const percentage = Number(
        participant.shareValue !== undefined ? participant.shareValue : participant.owedAmount || 0,
      );
      const provisional = this.roundCurrency((amount * percentage) / 100);
      accumulator[participant.id || ''] = provisional;

      if (index === participants.length - 1) {
        const currentTotal = Object.values(accumulator).reduce((sum, value) => sum + value, 0);
        accumulator[participant.id || ''] = this.roundCurrency(
          provisional + (amount - currentTotal),
        );
      }

      return accumulator;
    }, {});
  }

  private computeSharesOwedAmounts(participants: CollaborationParticipantInput[], amount: number) {
    const totalShares = participants.reduce(
      (sum, participant) => sum + Number(participant.shareValue || 0),
      0,
    );

    if (totalShares <= 0) {
      throw new BadRequestException('Shares split requires participant share values');
    }

    return participants.reduce<Record<string, number>>((accumulator, participant, index) => {
      const shares = Number(participant.shareValue || 0);
      const provisional = this.roundCurrency((amount * shares) / totalShares);
      accumulator[participant.id || ''] = provisional;

      if (index === participants.length - 1) {
        const currentTotal = Object.values(accumulator).reduce((sum, value) => sum + value, 0);
        accumulator[participant.id || ''] = this.roundCurrency(
          provisional + (amount - currentTotal),
        );
      }

      return accumulator;
    }, {});
  }

  private normalizeSettlementRecord(
    record: SettlementRecordInput,
    index: number,
    currency?: string | null,
  ) {
    const amount = Number(record.amount || 0);
    if (amount <= 0) {
      throw new BadRequestException('Settlement amount must be greater than 0');
    }

    return {
      id: record.id || `settlement-${index + 1}`,
      fromParticipantId: record.fromParticipantId,
      toParticipantId: record.toParticipantId,
      amount: this.roundCurrency(amount),
      currency: record.currency || currency || null,
      note: record.note || null,
      recordedByUserId: record.recordedByUserId || null,
      recordedAt: record.recordedAt || new Date().toISOString(),
    };
  }

  private computeBalanceSummary(
    participants: Array<{
      id: string;
      displayName: string;
      paidAmount: number;
      owedAmount: number;
      netBalance: number;
    }>,
    settlementRecords: ReturnType<typeof this.normalizeSettlementRecord>[],
  ) {
    const effectiveBalances = participants.reduce<Record<string, number>>(
      (accumulator, participant) => {
        accumulator[participant.id] = participant.netBalance;
        return accumulator;
      },
      {},
    );

    settlementRecords.forEach((record) => {
      effectiveBalances[record.fromParticipantId] = this.roundCurrency(
        (effectiveBalances[record.fromParticipantId] || 0) + record.amount,
      );
      effectiveBalances[record.toParticipantId] = this.roundCurrency(
        (effectiveBalances[record.toParticipantId] || 0) - record.amount,
      );
    });

    const participantSummaries = participants.map((participant) => {
      const outstandingBalance = this.roundCurrency(effectiveBalances[participant.id] || 0);
      return {
        participantId: participant.id,
        displayName: participant.displayName,
        paidAmount: participant.paidAmount,
        owedAmount: participant.owedAmount,
        netBalance: participant.netBalance,
        outstandingBalance,
        payable: outstandingBalance < 0 ? Math.abs(outstandingBalance) : 0,
        receivable: outstandingBalance > 0 ? outstandingBalance : 0,
      };
    });

    const totalReceivable = this.roundCurrency(
      participantSummaries.reduce((sum, participant) => sum + participant.receivable, 0),
    );
    const totalPayable = this.roundCurrency(
      participantSummaries.reduce((sum, participant) => sum + participant.payable, 0),
    );

    return {
      participants: participantSummaries,
      totalOutstanding: Math.max(totalReceivable, totalPayable),
      totalReceivable,
      totalPayable,
      isSettled: totalReceivable <= this.epsilon && totalPayable <= this.epsilon,
      effectiveBalances,
    };
  }

  private computeSettlementSuggestions(
    effectiveBalances: Record<string, number>,
    currency?: string | null,
  ) {
    const debtors = Object.entries(effectiveBalances)
      .filter(([, balance]) => balance < -this.epsilon)
      .map(([participantId, balance]) => ({ participantId, balance }))
      .sort((left, right) => left.balance - right.balance);
    const creditors = Object.entries(effectiveBalances)
      .filter(([, balance]) => balance > this.epsilon)
      .map(([participantId, balance]) => ({ participantId, balance }))
      .sort((left, right) => right.balance - left.balance);

    const suggestions: Array<{
      fromParticipantId: string;
      toParticipantId: string;
      amount: number;
      currency?: string | null;
    }> = [];

    let debtorIndex = 0;
    let creditorIndex = 0;

    while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
      const debtor = debtors[debtorIndex];
      const creditor = creditors[creditorIndex];
      const amount = this.roundCurrency(Math.min(Math.abs(debtor.balance), creditor.balance));

      if (amount > this.epsilon) {
        suggestions.push({
          fromParticipantId: debtor.participantId,
          toParticipantId: creditor.participantId,
          amount,
          currency: currency || null,
        });
      }

      debtor.balance = this.roundCurrency(debtor.balance + amount);
      creditor.balance = this.roundCurrency(creditor.balance - amount);

      if (Math.abs(debtor.balance) <= this.epsilon) {
        debtorIndex += 1;
      }
      if (Math.abs(creditor.balance) <= this.epsilon) {
        creditorIndex += 1;
      }
    }

    return suggestions;
  }

  private approxEqual(left: number, right: number) {
    return Math.abs(left - right) <= this.epsilon;
  }

  private roundCurrency(value: number) {
    return Number((value || 0).toFixed(2));
  }
}
