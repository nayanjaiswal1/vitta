"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const transaction_collaboration_service_1 = require("./transaction-collaboration.service");
const transaction_dto_1 = require("./dto/transaction.dto");
describe('TransactionCollaborationService', () => {
    const service = new transaction_collaboration_service_1.TransactionCollaborationService();
    it('computes equal splits, balances, and settlement suggestions', () => {
        const collaboration = service.normalizeCollaboration({
            contextType: 'shared',
            splitMethod: 'equal',
            payerParticipantId: 'owner',
            participants: [
                { id: 'owner', displayName: 'You', userId: 'user-1', isOwner: true },
                { id: 'friend', displayName: 'Amit' },
            ],
        }, {
            amount: 120,
            scope: transaction_dto_1.TransactionScope.SHARED,
            ownerUserId: 'user-1',
            currency: 'INR',
        });
        expect(collaboration?.participants).toEqual(expect.arrayContaining([
            expect.objectContaining({
                id: 'owner',
                paidAmount: 120,
                owedAmount: 60,
                netBalance: 60,
            }),
            expect.objectContaining({
                id: 'friend',
                paidAmount: 0,
                owedAmount: 60,
                netBalance: -60,
            }),
        ]));
        expect(collaboration?.settlementSuggestions).toEqual([
            expect.objectContaining({
                fromParticipantId: 'friend',
                toParticipantId: 'owner',
                amount: 60,
            }),
        ]);
    });
    it('applies percentage splits and recorded settlements to outstanding balances', () => {
        const collaboration = service.normalizeCollaboration({
            contextType: 'shared',
            splitMethod: 'percentage',
            payerParticipantId: 'owner',
            participants: [
                { id: 'owner', displayName: 'You', userId: 'user-1', isOwner: true, shareValue: 25 },
                { id: 'friend', displayName: 'Amit', shareValue: 75 },
            ],
            settlementRecords: [
                {
                    fromParticipantId: 'friend',
                    toParticipantId: 'owner',
                    amount: 30,
                    recordedAt: '2026-03-07T00:00:00.000Z',
                },
            ],
        }, {
            amount: 200,
            scope: transaction_dto_1.TransactionScope.SHARED,
            ownerUserId: 'user-1',
            currency: 'INR',
        });
        expect(collaboration?.balanceSummary).toEqual(expect.objectContaining({
            totalOutstanding: 120,
            settlementCount: 1,
        }));
        expect(collaboration?.balanceSummary?.participants).toEqual(expect.arrayContaining([
            expect.objectContaining({
                participantId: 'friend',
                payable: 120,
            }),
        ]));
    });
    it('summarizes aggregate ledger balances and settlement suggestions', () => {
        const ledger = service.summarizeLedger({
            participants: [
                { id: 'owner', displayName: 'You', userId: 'user-1', isOwner: true },
                { id: 'friend', displayName: 'Amit' },
                { id: 'sara', displayName: 'Sara' },
            ],
            entries: [
                {
                    payerParticipantId: 'owner',
                    amount: 90,
                    owedAmounts: {
                        owner: 30,
                        friend: 30,
                        sara: 30,
                    },
                },
                {
                    payerParticipantId: 'friend',
                    amount: 30,
                    owedAmounts: {
                        owner: 15,
                        friend: 15,
                    },
                },
            ],
            settlementRecords: [
                {
                    fromParticipantId: 'sara',
                    toParticipantId: 'owner',
                    amount: 10,
                    recordedAt: '2026-03-07T00:00:00.000Z',
                },
            ],
            currency: 'INR',
        });
        expect(ledger.balanceSummary.participants).toEqual(expect.arrayContaining([
            expect.objectContaining({
                participantId: 'owner',
                outstandingBalance: 35,
            }),
            expect.objectContaining({
                participantId: 'friend',
                outstandingBalance: -15,
            }),
            expect.objectContaining({
                participantId: 'sara',
                outstandingBalance: -20,
            }),
        ]));
        expect(ledger.settlementSuggestions).toEqual([
            expect.objectContaining({
                fromParticipantId: 'sara',
                toParticipantId: 'owner',
                amount: 20,
            }),
            expect.objectContaining({
                fromParticipantId: 'friend',
                toParticipantId: 'owner',
                amount: 15,
            }),
        ]);
    });
});
//# sourceMappingURL=transaction-collaboration.service.spec.js.map