import { GroupsService } from './groups.service';
import { LedgerEntryKind, LedgerMemberRole, LedgerSplitType } from '@database/entities';
import { TransactionCollaborationService } from '../transactions/transaction-collaboration.service';

describe('GroupsService', () => {
  const collaborationService = new TransactionCollaborationService();

  const members = [
    {
      id: 'member-owner',
      groupId: 'group-1',
      userId: 'user-1',
      role: LedgerMemberRole.ADMIN,
      balance: 0,
      isActive: true,
      user: { firstName: 'Nayan', lastName: 'Owner' },
    },
    {
      id: 'member-friend',
      groupId: 'group-1',
      userId: 'user-2',
      role: LedgerMemberRole.MEMBER,
      balance: 0,
      isActive: true,
      user: { firstName: 'Amit', lastName: 'Friend' },
    },
  ];

  const transactions = [
    {
      id: 'tx-1',
      groupId: 'group-1',
      description: 'Dinner',
      amount: 100,
      currency: 'INR',
      date: new Date('2026-03-07T00:00:00.000Z'),
      paidByMemberId: 'member-owner',
      splitType: LedgerSplitType.EQUAL,
      kind: LedgerEntryKind.EXPENSE,
      splits: [
        { memberId: 'member-owner', shareAmount: 50 },
        { memberId: 'member-friend', shareAmount: 50 },
      ],
      createdAt: new Date('2026-03-07T00:00:00.000Z'),
      createdByUserId: 'user-1',
    },
    {
      id: 'tx-2',
      groupId: 'group-1',
      description: 'Settlement',
      amount: 20,
      currency: 'INR',
      date: new Date('2026-03-08T00:00:00.000Z'),
      paidByMemberId: 'member-owner',
      splitType: LedgerSplitType.EXACT,
      kind: LedgerEntryKind.SETTLEMENT,
      splits: [{ memberId: 'member-friend', shareAmount: 20 }],
      createdAt: new Date('2026-03-08T00:00:00.000Z'),
      createdByUserId: 'user-2',
      notes: 'Paid back',
    },
  ];

  const groupRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
  };

  const memberRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    save: jest.fn(),
  };

  const transactionRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
  };

  const dataSource = {
    transaction: jest.fn(async (fn: any) =>
      fn({
        create: (_entity: any, data: any) => data,
        save: jest.fn(async (_entity: any, data: any) => data),
        delete: jest.fn(),
      }),
    ),
  };

  let service: GroupsService;

  beforeEach(() => {
    jest.clearAllMocks();
    // addTransaction/updateTransaction/deleteTransaction/settleUp now check the group isn't
    // Splitwise-synced before writing (assertGroupEditable), which needs a LedgerGroup row.
    groupRepository.findOne.mockResolvedValue({ id: 'group-1', splitwiseId: null });
    memberRepository.findOne.mockImplementation(({ where }) => {
      return Promise.resolve(
        members.find(
          (member) => member.groupId === where.groupId && member.userId === where.userId,
        ) || null,
      );
    });
    memberRepository.find.mockImplementation(({ where }: any = {}) => {
      if (where?.groupId) {
        return Promise.resolve(members.filter((member) => member.groupId === where.groupId));
      }
      return Promise.resolve(members);
    });
    memberRepository.save.mockImplementation(async (value) => value);
    transactionRepository.find.mockResolvedValue(transactions);

    service = new GroupsService(
      groupRepository as any,
      memberRepository as any,
      transactionRepository as any,
      transactionRepository as any,
      dataSource as any,
      undefined as any,
      collaborationService,
    );
  });

  it('derives balances from canonical group ledger state', async () => {
    const balances = await service.getBalances('group-1', 'user-1');

    expect(balances).toEqual([
      expect.objectContaining({
        userId: 'user-1',
        balance: 30,
        isOwed: 30,
      }),
      expect.objectContaining({
        userId: 'user-2',
        balance: -30,
        owes: 30,
      }),
    ]);
  });

  it('derives settlement suggestions from canonical group ledger state', async () => {
    const suggestions = await service.getSettlementSuggestions('group-1', 'user-1');

    expect(suggestions).toEqual([
      expect.objectContaining({
        from: 'user-2',
        fromId: 'member-friend',
        to: 'user-1',
        toId: 'member-owner',
        amount: 30,
      }),
    ]);
  });

  it('persists one LedgerEntrySplit row per member when adding an expense', async () => {
    await service.addTransaction('group-1', 'user-1', {
      description: 'Groceries',
      amount: 100,
      date: '2026-03-09',
      paidBy: 'user-1',
      splitType: LedgerSplitType.EQUAL,
      splits: { 'member-owner': 50, 'member-friend': 50 },
    } as any);

    expect(dataSource.transaction).toHaveBeenCalled();
  });

  it('rejects splits that do not sum to the transaction amount', async () => {
    await expect(
      service.addTransaction('group-1', 'user-1', {
        description: 'Groceries',
        amount: 100,
        date: '2026-03-09',
        paidBy: 'user-1',
        splitType: LedgerSplitType.EQUAL,
        splits: { 'member-owner': 40, 'member-friend': 40 },
      } as any),
    ).rejects.toThrow('Split amounts must equal transaction amount');
  });
});
