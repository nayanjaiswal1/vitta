"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const households_controller_1 = require("./households.controller");
describe('HouseholdsController', () => {
    let controller;
    let householdService;
    let allowanceService;
    let privacyService;
    let spendingLimitService;
    const mockRequest = {
        user: { id: 'user-1' },
        membership: { role: 'OWNER', householdId: 'household-1' },
    };
    beforeEach(() => {
        householdService = {
            create: jest.fn(),
            findAll: jest.fn(),
            findOne: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
            transferOwnership: jest.fn(),
            getHouseholdSummary: jest.fn(),
        };
        allowanceService = {
            create: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
            findAll: jest.fn(),
        };
        privacyService = {
            createOrUpdate: jest.fn(),
        };
        spendingLimitService = {};
        controller = new households_controller_1.HouseholdsController(householdService, spendingLimitService, allowanceService, privacyService);
    });
    describe('getHouseholdSummary', () => {
        it('should return household summary', async () => {
            const mockSummary = {
                household: { id: 'household-1', name: 'Test' },
                memberCount: 2,
                accountCount: 1,
                totalBalance: 5000,
                totalIncome: 10000,
                totalExpenses: 5000,
                monthlyIncome: 5000,
                monthlyExpenses: 2500,
                recentTransactions: [],
            };
            householdService.getHouseholdSummary.mockResolvedValue(mockSummary);
            const result = await controller.getHouseholdSummary('household-1', mockRequest);
            expect(result).toEqual(mockSummary);
            expect(householdService.getHouseholdSummary).toHaveBeenCalledWith('household-1', 'user-1');
        });
    });
    describe('createAllowance', () => {
        it('should create allowance', async () => {
            const mockAllowance = { id: 'allowance-1', amount: 100 };
            allowanceService.create.mockResolvedValue(mockAllowance);
            const result = await controller.createAllowance('household-1', { amount: 100, memberId: 'user-2' }, mockRequest);
            expect(result).toEqual(mockAllowance);
            expect(allowanceService.create).toHaveBeenCalled();
        });
    });
    describe('listAllowances', () => {
        it('should return list of allowances', async () => {
            const mockAllowances = [{ id: 'allowance-1' }];
            allowanceService.findAll.mockResolvedValue(mockAllowances);
            const result = await controller.listAllowances('household-1', mockRequest);
            expect(result).toEqual(mockAllowances);
        });
    });
    describe('updateAllowance', () => {
        it('should update allowance', async () => {
            const mockAllowance = { id: 'allowance-1', amount: 200 };
            allowanceService.update.mockResolvedValue(mockAllowance);
            const result = await controller.updateAllowance('household-1', 'allowance-1', { amount: 200 }, mockRequest);
            expect(result).toEqual(mockAllowance);
        });
    });
    describe('deleteAllowance', () => {
        it('should delete allowance', async () => {
            allowanceService.delete.mockResolvedValue(undefined);
            const result = await controller.deleteAllowance('household-1', 'allowance-1', mockRequest);
            expect(result).toEqual({ message: 'Allowance deleted successfully' });
        });
    });
    describe('createPrivacyRule', () => {
        it('should create privacy rule', async () => {
            const mockRule = { id: 'rule-1', transactionId: 'tx-1' };
            privacyService.createOrUpdate.mockResolvedValue(mockRule);
            const result = await controller.createPrivacyRule('household-1', { transactionId: 'tx-1', type: 'MASKED_DETAILS', hiddenFrom: ['user-2'] }, mockRequest);
            expect(result).toEqual(mockRule);
        });
    });
});
//# sourceMappingURL=households.controller.spec.js.map