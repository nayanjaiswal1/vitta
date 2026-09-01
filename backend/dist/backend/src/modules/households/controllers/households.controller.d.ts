import { HouseholdService } from '../services/household.service';
import { SpendingLimitService } from '../services/spending-limit.service';
import { AllowanceService } from '../services/allowance.service';
import { PrivacyService } from '../services/privacy.service';
import { CreateHouseholdDto } from '../dto/create-household.dto';
import { UpdateHouseholdDto } from '../dto/update-household.dto';
import { CreateAllowanceDto } from '../dto/create-allowance.dto';
import { UpdateAllowanceDto } from '../dto/update-allowance.dto';
import { CreatePrivacyRuleDto } from '../dto/create-privacy-rule.dto';
export declare class HouseholdsController {
    private readonly householdService;
    private readonly spendingLimitService;
    private readonly allowanceService;
    private readonly privacyService;
    constructor(householdService: HouseholdService, spendingLimitService: SpendingLimitService, allowanceService: AllowanceService, privacyService: PrivacyService);
    createHousehold(createHouseholdDto: CreateHouseholdDto, req: any): Promise<import("../entities/household.entity").Household>;
    listHouseholds(req: any): Promise<import("../entities/household.entity").Household[]>;
    getHousehold(id: string, req: any): Promise<import("../entities/household.entity").Household>;
    updateHousehold(id: string, updateHouseholdDto: UpdateHouseholdDto, req: any): Promise<import("../entities/household.entity").Household>;
    deleteHousehold(id: string, req: any): Promise<{
        message: string;
    }>;
    transferOwnership(id: string, newOwnerId: string, req: any): Promise<void>;
    getHouseholdSummary(id: string, req: any): Promise<{
        household: import("../entities/household.entity").Household;
        memberCount: number;
        accountCount: number;
        totalBalance: number;
        totalIncome: number;
        totalExpenses: number;
        monthlyIncome: number;
        monthlyExpenses: number;
        recentTransactions: import("../../../database/entities").Transaction[];
    }>;
    createAllowance(householdId: string, createDto: CreateAllowanceDto, req: any): Promise<import("../entities/allowance.entity").Allowance>;
    listAllowances(householdId: string, req: any): Promise<import("../entities/allowance.entity").Allowance[]>;
    getAllowance(householdId: string, allowanceId: string, req: any): Promise<import("../entities/allowance.entity").Allowance>;
    updateAllowance(householdId: string, allowanceId: string, updateDto: UpdateAllowanceDto, req: any): Promise<import("../entities/allowance.entity").Allowance>;
    deleteAllowance(householdId: string, allowanceId: string, req: any): Promise<{
        message: string;
    }>;
    createPrivacyRule(householdId: string, createDto: CreatePrivacyRuleDto, req: any): Promise<import("../entities/transaction-privacy-rule.entity").TransactionPrivacyRule>;
}
