import { Response } from 'express';
import { StatementSyncService } from './statement-sync.service';
import { ApplyStatementSyncDto } from './dto/apply-statement-sync.dto';
export declare class StatementSyncController {
    private readonly statementSyncService;
    constructor(statementSyncService: StatementSyncService);
    getKit(userId: string): Promise<{
        prompt: string;
        jsonTemplate: {
            statements: {
                account: {
                    name: string;
                    accountNumberLast4: string;
                    bankName: string;
                };
                transactions: ({
                    date: string;
                    description: string;
                    amount: number;
                    type: string;
                    referenceNumber: string;
                } | {
                    date: string;
                    description: string;
                    amount: number;
                    type: string;
                    referenceNumber?: undefined;
                })[];
            }[];
        };
    }>;
    downloadTemplate(res: Response): void;
    preview(userId: string, file: Express.Multer.File, accountOverrides?: string): Promise<{
        fileName: string;
        statements: ({
            lines: {
                tx: import("./statement-format").StatementTx;
                match: any;
            }[];
            onlyInApp: any[];
            source: import("./statement-format").StatementAccountRef;
            account: {
                id: string;
                name: string;
                type: import("../../database/entities").AccountType;
                currency: string;
            };
            matchReason: string;
            errors: import("./statement-format").RowError[];
        } | {
            lines: import("./statement-matcher").StatementMatch[];
            onlyInApp: import("./statement-matcher").AppTx[];
            source: import("./statement-format").StatementAccountRef;
            account: {
                id: string;
                name: string;
                type: import("../../database/entities").AccountType;
                currency: string;
            };
            matchReason: string;
            errors: import("./statement-format").RowError[];
        })[];
        accounts: {
            id: string;
            name: string;
            type: import("../../database/entities").AccountType;
        }[];
    }>;
    apply(userId: string, dto: ApplyStatementSyncDto): Promise<{
        created: number;
        updated: number;
        deleted: number;
        failures: import("./statement-sync.service").SyncFailure[];
    }>;
}
