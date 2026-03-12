import { GroupsService } from './groups.service';
import { GroupMemberRole, SplitType } from '@database/entities';
import { TransactionCollaborationService } from '../transactions/transaction-collaboration.service';

describe('GroupsService', () => {
  const collaborationService = new TransactionCollaborationService();

  const members = [
    {
      id: 'member-owner',
      groupId: 'group-1',
      userId: 'user-1',
      role: GroupMemberRole.ADMIN,
      balance: 0,
      isActive: true,
      isExternalContact: false,
      user: { firstName: 'Nayan', lastName: 'Owner' },
    },
    {
      id: 'member-friend',
      groupId: 'group-1',
      userId: 'user-2',
      role: GroupMemberRole.MEMBER,
      balance: 0,
      isActive: true,
      isExternalContact: false,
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
      paidBy: 'user-1',
      splitType: SplitType.EQUAL,
      splits: { 'user-1': 50, 'user-2': 50 },
      isSettlement: false,
      isDeleted: false,
      createdAt: new Date('2026-03-07T00:00:00.000Z'),
      createdBy: 'user-1',
    },
    {
      id: 'tx-2',
      groupId: 'group-1',
      description: 'Settlement',
      amount: 20,
      currency: 'INR',
      date: new Date('2026-03-08T00:00:00.000Z'),
      paidBy: 'user-1',
      splitType: SplitType.CUSTOM,
      splits: { 'user-2': 20 },
      isSettlement: true,
      isDeleted: false,
      createdAt: new Date('2026-03-08T00:00:00.000Z'),
      createdBy: 'user-2',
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

  let service: GroupsService;

  beforeEach(() => {
    jest.clearAllMocks();
    memberRepository.findOne.mockImplementation(({ where }) => {
      if (where.groupId === 'group-1' && where.userId === 'user-1' && where.isActive === true) {
        return Promise.resolve(members[0]);
      }

      return Promise.resolve(
        members.find(
          (member) => member.groupId === where.groupId && member.userId === where.userId,
        ) || null,
      );
    });
    memberRepository.find.mockResolvedValue(members);
    memberRepository.save.mockImplementation(async (value) => value);
    transactionRepository.find.mockResolvedValue(transactions);

    service = new GroupsService(
      groupRepository as any,
      memberRepository as any,
      transactionRepository as any,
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
});
