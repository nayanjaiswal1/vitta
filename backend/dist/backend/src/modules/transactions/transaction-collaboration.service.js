"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionCollaborationService = void 0;
const common_1 = require("@nestjs/common");
const transaction_dto_1 = require("./dto/transaction.dto");
let TransactionCollaborationService = class TransactionCollaborationService {
    constructor() {
        this.epsilon = 0.01;
    }
    summarizeLedger(options) {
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
        const paidAmounts = participants.reduce((accumulator, participant) => {
            accumulator[participant.id] = 0;
            return accumulator;
        }, {});
        const owedAmounts = participants.reduce((accumulator, participant) => {
            accumulator[participant.id] = 0;
            return accumulator;
        }, {});
        const participantIds = new Set(participants.map((participant) => participant.id));
        options.entries.forEach((entry) => {
            const amount = this.roundCurrency(Number(entry.amount || 0));
            if (amount <= 0) {
                throw new common_1.BadRequestException('Ledger entry amount must be greater than 0');
            }
            if (!participantIds.has(entry.payerParticipantId)) {
                throw new common_1.BadRequestException('Ledger entry payer must belong to the participant set');
            }
            const entryOwedTotal = Object.entries(entry.owedAmounts || {}).reduce((sum, [participantId, owedAmount]) => {
                if (!participantIds.has(participantId)) {
                    throw new common_1.BadRequestException('Ledger entry participant must belong to the participant set');
                }
                const normalizedOwedAmount = this.roundCurrency(Number(owedAmount || 0));
                if (normalizedOwedAmount < 0) {
                    throw new common_1.BadRequestException('Ledger entry owed amounts must not be negative');
                }
                owedAmounts[participantId] = this.roundCurrency((owedAmounts[participantId] || 0) + normalizedOwedAmount);
                return sum + normalizedOwedAmount;
            }, 0);
            if (!this.approxEqual(entryOwedTotal, amount)) {
                throw new common_1.BadRequestException('Ledger entry owed amounts must equal the ledger amount');
            }
            paidAmounts[entry.payerParticipantId] = this.roundCurrency((paidAmounts[entry.payerParticipantId] || 0) + amount);
        });
        const balanceParticipants = participants.map((participant) => ({
            ...participant,
            isPayer: (paidAmounts[participant.id] || 0) > this.epsilon,
            paidAmount: this.roundCurrency(paidAmounts[participant.id] || 0),
            owedAmount: this.roundCurrency(owedAmounts[participant.id] || 0),
            netBalance: this.roundCurrency((paidAmounts[participant.id] || 0) - (owedAmounts[participant.id] || 0)),
        }));
        const settlementRecords = (options.settlementRecords || []).map((record, index) => this.normalizeSettlementRecord(record, index, options.currency));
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
            settlementSuggestions: this.computeSettlementSuggestions(balanceSummary.effectiveBalances, options.currency),
        };
    }
    normalizeCollaboration(collaboration, options) {
        if (!collaboration) {
            return null;
        }
        const amount = Number(options.amount || 0);
        if (amount <= 0) {
            throw new common_1.BadRequestException('Collaborative transaction amount must be greater than 0');
        }
        const participants = this.normalizeParticipants(collaboration.participants || [], options.ownerUserId, collaboration.payerParticipantId || null);
        if (participants.length === 0) {
            throw new common_1.BadRequestException('Collaborative transactions require at least one participant');
        }
        const splitMethod = collaboration.splitMethod || 'equal';
        const contextType = this.deriveContextType(collaboration.contextType, options.scope);
        const payerParticipantId = collaboration.payerParticipantId || this.resolvePayerParticipantId(participants);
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
        const settlementRecords = (collaboration.settlementRecords || []).map((record, index) => this.normalizeSettlementRecord(record, index, options.currency));
        const balanceSummary = this.computeBalanceSummary(balanceParticipants, settlementRecords);
        const settlementSuggestions = this.computeSettlementSuggestions(balanceSummary.effectiveBalances, options.currency);
        return {
            contextType,
            contextId: collaboration.contextId || null,
            payerParticipantId,
            splitMethod,
            participants: balanceParticipants,
            totals: {
                paid: this.roundCurrency(balanceParticipants.reduce((sum, participant) => sum + participant.paidAmount, 0)),
                owed: this.roundCurrency(balanceParticipants.reduce((sum, participant) => sum + participant.owedAmount, 0)),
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
    appendSettlementRecord(collaboration, settlementRecord, options) {
        if (!collaboration) {
            throw new common_1.BadRequestException('Transaction is not collaborative');
        }
        const normalized = this.normalizeCollaboration(collaboration, options);
        const participantIds = new Set(normalized?.participants.map((participant) => participant.id));
        if (!participantIds.has(settlementRecord.fromParticipantId) ||
            !participantIds.has(settlementRecord.toParticipantId)) {
            throw new common_1.BadRequestException('Settlement participants must belong to the transaction');
        }
        const nextCollaboration = {
            ...collaboration,
            settlementRecords: [...(normalized?.settlementRecords || []), settlementRecord],
        };
        return this.normalizeCollaboration(nextCollaboration, options);
    }
    normalizeParticipants(participants, ownerUserId, payerParticipantId) {
        return participants.map((participant, index) => {
            const participantId = participant.id || `participant-${index + 1}`;
            const kind = participant.kind || (participant.userId ? 'user' : 'ad_hoc');
            const displayName = participant.displayName ||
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
                shareValue: participant.shareValue !== undefined ? Number(participant.shareValue) : undefined,
                protectedFields: Array.from(new Set(protectedFields)),
            };
        });
    }
    deriveContextType(explicitContextType, scope) {
        if (explicitContextType) {
            return explicitContextType;
        }
        if (scope === transaction_dto_1.TransactionScope.SHARED ||
            scope === transaction_dto_1.TransactionScope.GROUP ||
            scope === transaction_dto_1.TransactionScope.FAMILY ||
            scope === transaction_dto_1.TransactionScope.LEND ||
            scope === transaction_dto_1.TransactionScope.BORROW) {
            return scope;
        }
        throw new common_1.BadRequestException('Unsupported collaboration scope');
    }
    resolvePayerParticipantId(participants) {
        return participants.find((participant) => participant.isOwner)?.id || participants[0]?.id;
    }
    computePaidAmounts(participants, amount, payerParticipantId) {
        const explicitPaid = participants.reduce((sum, participant) => sum + Number(participant.paidAmount || 0), 0);
        if (explicitPaid <= this.epsilon) {
            return {
                [payerParticipantId]: amount,
            };
        }
        if (!this.approxEqual(explicitPaid, amount)) {
            throw new common_1.BadRequestException('Participant paid amounts must equal the transaction amount');
        }
        return participants.reduce((accumulator, participant) => {
            accumulator[participant.id || ''] = Number(participant.paidAmount || 0);
            return accumulator;
        }, {});
    }
    computeOwedAmounts(participants, amount, splitMethod) {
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
    computeEqualOwedAmounts(participants, amount) {
        const beneficiaryCount = participants.length;
        if (beneficiaryCount === 0) {
            throw new common_1.BadRequestException('Equal split requires participants');
        }
        const equalShare = this.roundCurrency(amount / beneficiaryCount);
        let remainder = this.roundCurrency(amount - equalShare * beneficiaryCount);
        return participants.reduce((accumulator, participant, index) => {
            const adjustment = index === beneficiaryCount - 1 ? remainder : 0;
            accumulator[participant.id || ''] = this.roundCurrency(equalShare + adjustment);
            remainder = this.roundCurrency(remainder - adjustment);
            return accumulator;
        }, {});
    }
    computeExactOwedAmounts(participants, amount) {
        const total = participants.reduce((sum, participant) => sum + Number(participant.owedAmount || 0), 0);
        if (!this.approxEqual(total, amount)) {
            throw new common_1.BadRequestException('Exact split amounts must equal the transaction amount');
        }
        return participants.reduce((accumulator, participant) => {
            accumulator[participant.id || ''] = this.roundCurrency(Number(participant.owedAmount || 0));
            return accumulator;
        }, {});
    }
    computePercentageOwedAmounts(participants, amount) {
        const percentageTotal = participants.reduce((sum, participant) => sum +
            Number(participant.shareValue !== undefined
                ? participant.shareValue
                : participant.owedAmount || 0), 0);
        if (!this.approxEqual(percentageTotal, 100)) {
            throw new common_1.BadRequestException('Percentage splits must total 100');
        }
        return participants.reduce((accumulator, participant, index) => {
            const percentage = Number(participant.shareValue !== undefined ? participant.shareValue : participant.owedAmount || 0);
            const provisional = this.roundCurrency((amount * percentage) / 100);
            accumulator[participant.id || ''] = provisional;
            if (index === participants.length - 1) {
                const currentTotal = Object.values(accumulator).reduce((sum, value) => sum + value, 0);
                accumulator[participant.id || ''] = this.roundCurrency(provisional + (amount - currentTotal));
            }
            return accumulator;
        }, {});
    }
    computeSharesOwedAmounts(participants, amount) {
        const totalShares = participants.reduce((sum, participant) => sum + Number(participant.shareValue || 0), 0);
        if (totalShares <= 0) {
            throw new common_1.BadRequestException('Shares split requires participant share values');
        }
        return participants.reduce((accumulator, participant, index) => {
            const shares = Number(participant.shareValue || 0);
            const provisional = this.roundCurrency((amount * shares) / totalShares);
            accumulator[participant.id || ''] = provisional;
            if (index === participants.length - 1) {
                const currentTotal = Object.values(accumulator).reduce((sum, value) => sum + value, 0);
                accumulator[participant.id || ''] = this.roundCurrency(provisional + (amount - currentTotal));
            }
            return accumulator;
        }, {});
    }
    normalizeSettlementRecord(record, index, currency) {
        const amount = Number(record.amount || 0);
        if (amount <= 0) {
            throw new common_1.BadRequestException('Settlement amount must be greater than 0');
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
    computeBalanceSummary(participants, settlementRecords) {
        const effectiveBalances = participants.reduce((accumulator, participant) => {
            accumulator[participant.id] = participant.netBalance;
            return accumulator;
        }, {});
        settlementRecords.forEach((record) => {
            effectiveBalances[record.fromParticipantId] = this.roundCurrency((effectiveBalances[record.fromParticipantId] || 0) + record.amount);
            effectiveBalances[record.toParticipantId] = this.roundCurrency((effectiveBalances[record.toParticipantId] || 0) - record.amount);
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
        const totalReceivable = this.roundCurrency(participantSummaries.reduce((sum, participant) => sum + participant.receivable, 0));
        const totalPayable = this.roundCurrency(participantSummaries.reduce((sum, participant) => sum + participant.payable, 0));
        return {
            participants: participantSummaries,
            totalOutstanding: Math.max(totalReceivable, totalPayable),
            totalReceivable,
            totalPayable,
            isSettled: totalReceivable <= this.epsilon && totalPayable <= this.epsilon,
            effectiveBalances,
        };
    }
    computeSettlementSuggestions(effectiveBalances, currency) {
        const debtors = Object.entries(effectiveBalances)
            .filter(([, balance]) => balance < -this.epsilon)
            .map(([participantId, balance]) => ({ participantId, balance }))
            .sort((left, right) => left.balance - right.balance);
        const creditors = Object.entries(effectiveBalances)
            .filter(([, balance]) => balance > this.epsilon)
            .map(([participantId, balance]) => ({ participantId, balance }))
            .sort((left, right) => right.balance - left.balance);
        const suggestions = [];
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
    approxEqual(left, right) {
        return Math.abs(left - right) <= this.epsilon;
    }
    roundCurrency(value) {
        return Number((value || 0).toFixed(2));
    }
};
exports.TransactionCollaborationService = TransactionCollaborationService;
exports.TransactionCollaborationService = TransactionCollaborationService = __decorate([
    (0, common_1.Injectable)()
], TransactionCollaborationService);
//# sourceMappingURL=transaction-collaboration.service.js.map