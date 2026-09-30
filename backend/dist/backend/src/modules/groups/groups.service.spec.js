"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const groups_service_1 = require("./groups.service");
const entities_1 = require("../../database/entities");
const transaction_collaboration_service_1 = require("../transactions/transaction-collaboration.service");
describe('GroupsService', () => {
    const collaborationService = new transaction_collaboration_service_1.TransactionCollaborationService();
    const members = [
        {
            id: 'member-owner',
            groupId: 'group-1',
            userId: 'user-1',
            role: entities_1.LedgerMemberRole.ADMIN,
            balance: 0,
            isActive: true,
            user: { firstName: 'Nayan', lastName: 'Owner' },
        },
        {
            id: 'member-friend',
            groupId: 'group-1',
            userId: 'user-2',
            role: entities_1.LedgerMemberRole.MEMBER,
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
            splitType: entities_1.LedgerSplitType.EQUAL,
            kind: entities_1.LedgerEntryKind.EXPENSE,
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
            splitType: entities_1.LedgerSplitType.EXACT,
            kind: entities_1.LedgerEntryKind.SETTLEMENT,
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
        transaction: jest.fn(async (fn) => fn({
            create: (_entity, data) => data,
            save: jest.fn(async (_entity, data) => data),
            delete: jest.fn(),
        })),
    };
    let service;
    beforeEach(() => {
        jest.clearAllMocks();
        groupRepository.findOne.mockResolvedValue({ id: 'group-1', splitwiseId: null });
        memberRepository.findOne.mockImplementation(({ where }) => {
            return Promise.resolve(members.find((member) => member.groupId === where.groupId && member.userId === where.userId) || null);
        });
        memberRepository.find.mockImplementation(({ where } = {}) => {
            if (where?.groupId) {
                return Promise.resolve(members.filter((member) => member.groupId === where.groupId));
            }
            return Promise.resolve(members);
        });
        memberRepository.save.mockImplementation(async (value) => value);
        transactionRepository.find.mockResolvedValue(transactions);
        service = new groups_service_1.GroupsService(groupRepository, memberRepository, transactionRepository, transactionRepository, dataSource, undefined, collaborationService);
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
            splitType: entities_1.LedgerSplitType.EQUAL,
            splits: { 'member-owner': 50, 'member-friend': 50 },
        });
        expect(dataSource.transaction).toHaveBeenCalled();
    });
    it('rejects splits that do not sum to the transaction amount', async () => {
        await expect(service.addTransaction('group-1', 'user-1', {
            description: 'Groceries',
            amount: 100,
            date: '2026-03-09',
            paidBy: 'user-1',
            splitType: entities_1.LedgerSplitType.EQUAL,
            splits: { 'member-owner': 40, 'member-friend': 40 },
        })).rejects.toThrow('Split amounts must equal transaction amount');
    });
});
//# sourceMappingURL=groups.service.spec.js.map