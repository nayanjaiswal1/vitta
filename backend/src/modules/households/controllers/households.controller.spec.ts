import { HouseholdsController } from './households.controller';
import { HouseholdService } from '../services/household.service';
import { AllowanceService } from '../services/allowance.service';
import { PrivacyService } from '../services/privacy.service';
import { SpendingLimitService } from '../services/spending-limit.service';

describe('HouseholdsController', () => {
  let controller: HouseholdsController;
  let householdService: Partial<HouseholdService>;
  let allowanceService: Partial<AllowanceService>;
  let privacyService: Partial<PrivacyService>;
  let spendingLimitService: Partial<SpendingLimitService>;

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

    controller = new HouseholdsController(
      householdService as HouseholdService,
      spendingLimitService as SpendingLimitService,
      allowanceService as AllowanceService,
      privacyService as PrivacyService,
    );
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
      (householdService.getHouseholdSummary as jest.Mock).mockResolvedValue(mockSummary);

      const result = await controller.getHouseholdSummary('household-1', mockRequest as any);

      expect(result).toEqual(mockSummary);
      expect(householdService.getHouseholdSummary).toHaveBeenCalledWith('household-1', 'user-1');
    });
  });

  describe('createAllowance', () => {
    it('should create allowance', async () => {
      const mockAllowance = { id: 'allowance-1', amount: 100 };
      (allowanceService.create as jest.Mock).mockResolvedValue(mockAllowance);

      const result = await controller.createAllowance(
        'household-1',
        { amount: 100, memberId: 'user-2' } as any,
        mockRequest as any,
      );

      expect(result).toEqual(mockAllowance);
      expect(allowanceService.create).toHaveBeenCalled();
    });
  });

  describe('listAllowances', () => {
    it('should return list of allowances', async () => {
      const mockAllowances = [{ id: 'allowance-1' }];
      (allowanceService.findAll as jest.Mock).mockResolvedValue(mockAllowances);

      const result = await controller.listAllowances('household-1', mockRequest as any);

      expect(result).toEqual(mockAllowances);
    });
  });

  describe('updateAllowance', () => {
    it('should update allowance', async () => {
      const mockAllowance = { id: 'allowance-1', amount: 200 };
      (allowanceService.update as jest.Mock).mockResolvedValue(mockAllowance);

      const result = await controller.updateAllowance(
        'household-1',
        'allowance-1',
        { amount: 200 } as any,
        mockRequest as any,
      );

      expect(result).toEqual(mockAllowance);
    });
  });

  describe('deleteAllowance', () => {
    it('should delete allowance', async () => {
      (allowanceService.delete as jest.Mock).mockResolvedValue(undefined);

      const result = await controller.deleteAllowance(
        'household-1',
        'allowance-1',
        mockRequest as any,
      );

      expect(result).toEqual({ message: 'Allowance deleted successfully' });
    });
  });

  describe('createPrivacyRule', () => {
    it('should create privacy rule', async () => {
      const mockRule = { id: 'rule-1', transactionId: 'tx-1' };
      (privacyService.createOrUpdate as jest.Mock).mockResolvedValue(mockRule);

      const result = await controller.createPrivacyRule(
        'household-1',
        { transactionId: 'tx-1', type: 'MASKED_DETAILS', hiddenFrom: ['user-2'] } as any,
        mockRequest as any,
      );

      expect(result).toEqual(mockRule);
    });
  });
});
