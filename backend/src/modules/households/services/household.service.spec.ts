import { HouseholdService } from './household.service';
import { Household } from '../entities/household.entity';
import {
  HouseholdMembership,
  HouseholdRole,
  MembershipStatus,
} from '../entities/household-membership.entity';

describe('HouseholdService', () => {
  let service: HouseholdService;
  let householdRepo: any;
  let membershipRepo: any;
  let transactionRepository: any;
  let dataSource: any;
  let cacheManager: any;
  let eventEmitter: any;
  let redisLockService: any;
  let auditService: any;

  const mockHousehold: Partial<Household> = {
    id: 'household-1',
    name: 'Test Household',
    createdBy: 'user-1',
    version: 1,
  };

  const mockMembership: Partial<HouseholdMembership> = {
    id: 'membership-1',
    householdId: 'household-1',
    userId: 'user-1',
    role: HouseholdRole.OWNER,
    status: MembershipStatus.ACTIVE,
  };

  beforeEach(() => {
    householdRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      softDelete: jest.fn(),
      manager: {
        find: jest.fn(),
        count: jest.fn(),
        findOne: jest.fn(),
        create: jest.fn(),
        save: jest.fn(),
        update: jest.fn(),
        query: jest.fn(),
      },
    };

    membershipRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
    };

    transactionRepository = {
      find: jest.fn(),
      createQueryBuilder: jest.fn(() => ({
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getRawOne: jest.fn().mockResolvedValue({}),
        getMany: jest.fn().mockResolvedValue([]),
      })),
    };

    dataSource = {
      transaction: jest.fn((callback) =>
        callback({
          findOne: jest.fn(),
          find: jest.fn(),
          create: jest.fn(),
          save: jest.fn(),
          update: jest.fn(),
          remove: jest.fn(),
          query: jest.fn(),
        }),
      ),
    };

    cacheManager = {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
    };

    eventEmitter = {
      emit: jest.fn(),
    };

    redisLockService = {
      acquire: jest.fn(() =>
        Promise.resolve({
          release: jest.fn(),
        }),
      ),
    };

    auditService = {
      log: jest.fn(),
    };

    service = new HouseholdService(
      householdRepo as any,
      membershipRepo as any,
      transactionRepository as any,
      dataSource as any,
      cacheManager as any,
      eventEmitter as any,
      redisLockService as any,
      auditService as any,
    );
  });

  describe('findOne', () => {
    it('should return cached household if available', async () => {
      cacheManager.get.mockResolvedValue(mockHousehold);

      const result = await service.findOne('household-1', 'user-1');

      expect(result).toEqual(mockHousehold);
      expect(householdRepo.findOne).not.toHaveBeenCalled();
    });

    it('should fetch household from database if not cached', async () => {
      cacheManager.get.mockResolvedValue(null);
      membershipRepo.findOne.mockResolvedValue(mockMembership);
      householdRepo.findOne.mockResolvedValue(mockHousehold);

      const result = await service.findOne('household-1', 'user-1');

      expect(result).toEqual(mockHousehold);
      expect(cacheManager.set).toHaveBeenCalled();
    });

    it('should throw NotFoundException if household not found', async () => {
      cacheManager.get.mockResolvedValue(null);
      membershipRepo.findOne.mockResolvedValue(null);

      await expect(service.findOne('household-1', 'user-1')).rejects.toThrow('Household not found');
    });
  });

  describe('findAll', () => {
    it('should return cached households if available', async () => {
      const cachedHouseholds = [mockHousehold];
      cacheManager.get.mockResolvedValue(cachedHouseholds);

      const result = await service.findAll('user-1');

      expect(result).toEqual(cachedHouseholds);
      expect(membershipRepo.find).not.toHaveBeenCalled();
    });

    it('should fetch households from database if not cached', async () => {
      const memberships = [
        { household: mockHousehold, userId: 'user-1', status: MembershipStatus.ACTIVE },
      ];
      cacheManager.get.mockResolvedValue(null);
      membershipRepo.find.mockResolvedValue(memberships);

      const result = await service.findAll('user-1');

      expect(result).toEqual([mockHousehold]);
    });
  });

  describe('getMembership', () => {
    it('should return cached membership if available', async () => {
      cacheManager.get.mockResolvedValue(mockMembership);

      const result = await service.getMembership('household-1', 'user-1');

      expect(result).toEqual(mockMembership);
    });

    it('should fetch membership from database if not cached', async () => {
      cacheManager.get.mockResolvedValue(null);
      membershipRepo.findOne.mockResolvedValue(mockMembership);

      const result = await service.getMembership('household-1', 'user-1');

      expect(result).toEqual(mockMembership);
      expect(cacheManager.set).toHaveBeenCalled();
    });
  });

  describe('isAdmin', () => {
    it('should return true if user is owner', async () => {
      membershipRepo.findOne.mockResolvedValue(mockMembership);

      const result = await service.isAdmin('household-1', 'user-1');

      expect(result).toBe(true);
    });

    it('should return true if user is co-admin', async () => {
      const coAdminMembership = { ...mockMembership, role: HouseholdRole.CO_ADMIN };
      membershipRepo.findOne.mockResolvedValue(coAdminMembership);

      const result = await service.isAdmin('household-1', 'user-1');

      expect(result).toBe(true);
    });

    it('should return false if user is member', async () => {
      const memberMembership = { ...mockMembership, role: HouseholdRole.ADULT_MEMBER };
      membershipRepo.findOne.mockResolvedValue(memberMembership);

      const result = await service.isAdmin('household-1', 'user-1');

      expect(result).toBe(false);
    });
  });

  describe('getHouseholdSummary', () => {
    it('should return summary with zero values when no accounts', async () => {
      membershipRepo.findOne.mockResolvedValue(mockMembership);
      householdRepo.findOne.mockResolvedValue(mockHousehold);
      membershipRepo.count.mockResolvedValue(2);
      householdRepo.manager.count.mockResolvedValue(0);
      householdRepo.manager.find.mockResolvedValue([]);

      const result = await service.getHouseholdSummary('household-1', 'user-1');

      expect(result.memberCount).toBe(2);
      expect(result.accountCount).toBe(0);
      expect(result.totalBalance).toBe(0);
    });

    it('should return summary with transaction data', async () => {
      membershipRepo.findOne.mockResolvedValue(mockMembership);
      householdRepo.findOne.mockResolvedValue(mockHousehold);
      membershipRepo.count.mockResolvedValue(2);
      householdRepo.manager.count.mockResolvedValue(1);
      householdRepo.manager.find.mockResolvedValue([{ accountId: 'account-1' }]);

      transactionRepository.createQueryBuilder.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getRawOne: jest
          .fn()
          .mockResolvedValueOnce({
            totalIncome: '10000',
            totalExpenses: '5000',
            totalBalance: '5000',
          })
          .mockResolvedValueOnce({ monthlyIncome: '5000', monthlyExpenses: '2500' }),
      });
      transactionRepository.find.mockResolvedValue([]);

      const result = await service.getHouseholdSummary('household-1', 'user-1');

      expect(result.memberCount).toBe(2);
      expect(result.accountCount).toBe(1);
      expect(result.totalIncome).toBe(10000);
      expect(result.totalExpenses).toBe(5000);
      expect(result.monthlyIncome).toBe(5000);
      expect(result.monthlyExpenses).toBe(2500);
    });

    it('should throw NotFoundException if user is not member', async () => {
      membershipRepo.findOne.mockResolvedValue(null);

      await expect(service.getHouseholdSummary('household-1', 'user-1')).rejects.toThrow(
        'Household not found',
      );
    });
  });
});
