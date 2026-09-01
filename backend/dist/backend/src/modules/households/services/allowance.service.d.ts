import { Repository, DataSource } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Allowance } from '../entities/allowance.entity';
import { HouseholdMembership } from '../entities/household-membership.entity';
import { CreateAllowanceDto } from '../dto/create-allowance.dto';
import { UpdateAllowanceDto } from '../dto/update-allowance.dto';
import { TransactionsService } from '@modules/transactions/transactions.service';
import { AuditService } from '@modules/audit/services/audit.service';
import { NotificationService } from '@modules/notifications/services/notification.service';
export declare class AllowanceService {
    private allowanceRepo;
    private membershipRepo;
    private dataSource;
    private eventEmitter;
    private transactionService;
    private auditService;
    private notificationService;
    private readonly logger;
    constructor(allowanceRepo: Repository<Allowance>, membershipRepo: Repository<HouseholdMembership>, dataSource: DataSource, eventEmitter: EventEmitter2, transactionService: TransactionsService, auditService: AuditService, notificationService: NotificationService);
    create(dto: CreateAllowanceDto, userId: string, householdId: string): Promise<Allowance>;
    update(allowanceId: string, dto: UpdateAllowanceDto, userId: string, householdId: string): Promise<Allowance>;
    delete(allowanceId: string, userId: string, householdId: string): Promise<void>;
    findAll(householdId: string, userId: string): Promise<Allowance[]>;
    getPaymentHistory(allowanceId: string, userId: string, householdId: string): Promise<any[]>;
    processDueAllowances(): Promise<void>;
    private processAllowance;
    private calculateNextPaymentDate;
}
