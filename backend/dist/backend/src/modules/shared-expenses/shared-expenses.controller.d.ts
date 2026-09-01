import { SharedExpensesService } from './shared-expenses.service';
import { CreatePersonalDebtDto, CreateGroupExpenseDto, AddTransactionDto, UpdateSharedExpenseGroupDto } from './dto/shared-expense.dto';
export declare class SharedExpensesController {
    private readonly sharedExpensesService;
    constructor(sharedExpensesService: SharedExpensesService);
    createPersonalDebt(req: any, dto: CreatePersonalDebtDto): Promise<import("../../database/entities").LedgerGroup>;
    createGroup(req: any, dto: CreateGroupExpenseDto): Promise<import("../../database/entities").LedgerGroup>;
    findAll(req: any, isOneToOne?: string, type?: string): Promise<import("../../database/entities").LedgerGroup[]>;
    getConsolidatedDebts(req: any): Promise<any[]>;
    findOne(req: any, id: string): Promise<import("../../database/entities").LedgerGroup>;
    update(req: any, id: string, dto: UpdateSharedExpenseGroupDto): Promise<import("../../database/entities").LedgerGroup>;
    remove(req: any, id: string): Promise<void>;
    addTransaction(req: any, id: string, dto: AddTransactionDto): Promise<import("../../database/entities").LedgerEntry>;
    checkDuplicate(req: any, identifier: string): Promise<{
        exists: boolean;
        group: import("../../database/entities").LedgerGroup;
    }>;
}
