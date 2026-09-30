"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const household_service_1 = require("./household.service");
const household_membership_entity_1 = require("../entities/household-membership.entity");
describe('HouseholdService', () => {
    let service;
    let householdRepo;
    let membershipRepo;
    let transactionRepository;
    let dataSource;
    let cacheManager;
    let eventEmitter;
    let redisLockService;
    let auditService;
    const mockHousehold = {
        id: 'household-1',
        name: 'Test Household',
        createdBy: 'user-1',
        version: 1,
    };
    const mockMembership = {
        id: 'membership-1',
        householdId: 'household-1',
        userId: 'user-1',
        role: household_membership_entity_1.HouseholdRole.OWNER,
        status: household_membership_entity_1.MembershipStatus.ACTIVE,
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
            transaction: jest.fn((callback) => callback({
                findOne: jest.fn(),
                find: jest.fn(),
                create: jest.fn(),
                save: jest.fn(),
                update: jest.fn(),
                remove: jest.fn(),
                query: jest.fn(),
            })),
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
            acquire: jest.fn(() => Promise.resolve({
                release: jest.fn(),
            })),
        };
        auditService = {
            log: jest.fn(),
        };
        service = new household_service_1.HouseholdService(householdRepo, membershipRepo, transactionRepository, dataSource, cacheManager, eventEmitter, redisLockService, auditService);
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
                { household: mockHousehold, userId: 'user-1', status: household_membership_entity_1.MembershipStatus.ACTIVE },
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
            const coAdminMembership = { ...mockMembership, role: household_membership_entity_1.HouseholdRole.CO_ADMIN };
            membershipRepo.findOne.mockResolvedValue(coAdminMembership);
            const result = await service.isAdmin('household-1', 'user-1');
            expect(result).toBe(true);
        });
        it('should return false if user is member', async () => {
            const memberMembership = { ...mockMembership, role: household_membership_entity_1.HouseholdRole.ADULT_MEMBER };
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
            await expect(service.getHouseholdSummary('household-1', 'user-1')).rejects.toThrow('Household not found');
        });
    });
});
//# sourceMappingURL=household.service.spec.js.map