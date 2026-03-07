import { TransactionCollaborationService } from './transaction-collaboration.service';
import { TransactionScope } from './dto/transaction.dto';

describe('TransactionCollaborationService', () => {
  const service = new TransactionCollaborationService();

  it('computes equal splits, balances, and settlement suggestions', () => {
    const collaboration = service.normalizeCollaboration(
      {
        contextType: 'shared',
        splitMethod: 'equal',
        payerParticipantId: 'owner',
        participants: [
          { id: 'owner', displayName: 'You', userId: 'user-1', isOwner: true },
          { id: 'friend', displayName: 'Amit' },
        ],
      },
      {
        amount: 120,
        scope: TransactionScope.SHARED,
        ownerUserId: 'user-1',
        currency: 'INR',
      },
    );

    expect(collaboration?.participants).toEqual(
      expect.arrayContaining([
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
      ]),
    );
    expect(collaboration?.settlementSuggestions).toEqual([
      expect.objectContaining({
        fromParticipantId: 'friend',
        toParticipantId: 'owner',
        amount: 60,
      }),
    ]);
  });

  it('applies percentage splits and recorded settlements to outstanding balances', () => {
    const collaboration = service.normalizeCollaboration(
      {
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
      },
      {
        amount: 200,
        scope: TransactionScope.SHARED,
        ownerUserId: 'user-1',
        currency: 'INR',
      },
    );

    expect(collaboration?.balanceSummary).toEqual(
      expect.objectContaining({
        totalOutstanding: 120,
        settlementCount: 1,
      }),
    );
    expect(collaboration?.balanceSummary?.participants).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          participantId: 'friend',
          payable: 120,
        }),
      ]),
    );
  });
});
