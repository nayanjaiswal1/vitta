import { Repository } from 'typeorm';
import { Reconciliation, ReconciliationLine, Transaction, Account } from '@database/entities';
import { StartReconciliationDto, MatchTransactionDto, UnmatchTransactionDto, CompleteReconciliationDto } from './dto';
export declare class ReconciliationService {
    private reconciliationRepository;
    private reconciliationLineRepository;
    private transactionRepository;
    private accountRepository;
    constructor(reconciliationRepository: Repository<Reconciliation>, reconciliationLineRepository: Repository<ReconciliationLine>, transactionRepository: Repository<Transaction>, accountRepository: Repository<Account>);
    startReconciliation(userId: string, dto: StartReconciliationDto): Promise<Reconciliation>;
    matchTransaction(userId: string, reconciliationId: string, dto: MatchTransactionDto): Promise<ReconciliationLine>;
    unmatchTransaction(userId: string, reconciliationId: string, dto: UnmatchTransactionDto): Promise<void>;
    completeReconciliation(userId: string, reconciliationId: string, dto: CompleteReconciliationDto): Promise<Reconciliation>;
    cancelReconciliation(userId: string, reconciliationId: string): Promise<void>;
    getReconciliation(userId: string, reconciliationId: string): Promise<Reconciliation>;
    private withSummary;
    getReconciliationHistory(userId: string, accountId: string): Promise<Reconciliation[]>;
    getReconciliationLines(userId: string, reconciliationId: string): Promise<ReconciliationLine[]>;
    autoMatchTransactions(userId: string, reconciliationId: string): Promise<{
        matched: number;
    }>;
    private findOne;
}
