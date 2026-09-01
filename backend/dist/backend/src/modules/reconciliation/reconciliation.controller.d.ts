import { ReconciliationService } from './reconciliation.service';
import { StartReconciliationDto, UploadStatementDto, MatchTransactionDto, UnmatchTransactionDto, CompleteReconciliationDto, AdjustBalanceDto } from './dto';
export declare class ReconciliationController {
    private readonly reconciliationService;
    constructor(reconciliationService: ReconciliationService);
    startReconciliation(req: any, dto: StartReconciliationDto): Promise<import("../../database/entities").Reconciliation>;
    uploadStatement(req: any, reconciliationId: string, dto: UploadStatementDto): Promise<void>;
    getReconciliation(req: any, reconciliationId: string): Promise<import("../../database/entities").Reconciliation>;
    matchTransaction(req: any, reconciliationId: string, dto: MatchTransactionDto): Promise<import("../../database/entities").ReconciliationLine>;
    unmatchTransaction(req: any, reconciliationId: string, dto: UnmatchTransactionDto): Promise<void>;
    completeReconciliation(req: any, reconciliationId: string, dto: CompleteReconciliationDto): Promise<import("../../database/entities").Reconciliation>;
    cancelReconciliation(req: any, reconciliationId: string): Promise<void>;
    getReconciliationHistory(req: any, accountId: string): Promise<import("../../database/entities").Reconciliation[]>;
    adjustBalance(req: any, reconciliationId: string, dto: AdjustBalanceDto): Promise<void>;
}
