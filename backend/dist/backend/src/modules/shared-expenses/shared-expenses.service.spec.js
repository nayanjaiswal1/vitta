"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const shared_expenses_service_1 = require("./shared-expenses.service");
const entities_1 = require("../../database/entities");
const ParticipantRole = { OWNER: entities_1.LedgerMemberRole.ADMIN, MEMBER: entities_1.LedgerMemberRole.MEMBER };
const SharedExpenseSplitType = entities_1.LedgerSplitType;
const transaction_collaboration_service_1 = require("../transactions/transaction-collaboration.service");
describe('SharedExpensesService', () => {
    const groupRepository = {
        findOne: jest.fn(),
        find: jest.fn(),
        save: jest.fn(),
    };
    const participantRepository = {
        findOne: jest.fn(),
        find: jest.fn(),
    };
    const transactionRepository = {
        find: jest.fn(),
    };
    const participants = [
        {
            id: 'participant-owner',
            groupId: 'group-1',
            userId: 'user-1',
            role: ParticipantRole.OWNER,
            balance: 0,
        },
        {
            id: 'participant-friend',
            groupId: 'group-1',
            userId: null,
            participantName: 'Amit',
            role: ParticipantRole.MEMBER,
            balance: 0,
        },
    ];
    const manager = {
        find: jest.fn(),
        save: jest.fn(async (value) => value),
    };
    const dataSource = {
        transaction: jest.fn(async (callback) => callback(manager)),
    };
    let service;
    beforeEach(() => {
        jest.clearAllMocks();
        service = new shared_expenses_service_1.SharedExpensesService(groupRepository, participantRepository, transactionRepository, dataSource, new transaction_collaboration_service_1.TransactionCollaborationService());
    });
    it('recalculates shared-expense balances through the canonical collaboration engine', async () => {
        manager.find.mockImplementation(async (entity, _options) => {
            if (entity.name === 'LedgerEntry') {
                return [
                    {
                        id: 'tx-1',
                        groupId: 'group-1',
                        amount: 90,
                        currency: 'INR',
                        paidByMemberId: 'participant-owner',
                        splitType: SharedExpenseSplitType.EQUAL,
                        splits: {
                            'participant-owner': 45,
                            'participant-friend': 45,
                        },
                        settlementForEntryId: null,
                        date: new Date('2026-03-07T00:00:00.000Z'),
                        createdAt: new Date('2026-03-07T00:00:00.000Z'),
                        createdBy: 'user-1',
                    },
                    {
                        id: 'tx-2',
                        groupId: 'group-1',
                        amount: 15,
                        currency: 'INR',
                        paidByMemberId: 'participant-owner',
                        splitType: SharedExpenseSplitType.FULL,
                        splits: {
                            'participant-friend': 15,
                        },
                        settlementForEntryId: 'tx-1',
                        date: new Date('2026-03-08T00:00:00.000Z'),
                        createdAt: new Date('2026-03-08T00:00:00.000Z'),
                        createdBy: 'user-1',
                    },
                ];
            }
            return participants;
        });
        await service.recalculateBalances('group-1', manager);
        expect(manager.save).toHaveBeenCalledWith(expect.objectContaining({
            id: 'participant-owner',
            balance: 30,
        }));
        expect(manager.save).toHaveBeenCalledWith(expect.objectContaining({
            id: 'participant-friend',
            balance: -30,
        }));
    });
});
//# sourceMappingURL=shared-expenses.service.spec.js.map