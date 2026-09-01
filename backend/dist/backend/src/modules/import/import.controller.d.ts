import { ImportService } from './import.service';
import { CreateImportDto, ParseFileDto, ConfirmImportDto, GetImportHistoryDto } from './dto/import.dto';
import { ImportStatus, User } from '@database/entities';
export declare class ImportController {
    private readonly importService;
    constructor(importService: ImportService);
    createImportLog(userId: string, createDto: CreateImportDto): Promise<import("@database/entities").ImportLog>;
    parseFile(user: User, parseDto: ParseFileDto): Promise<{
        success: boolean;
        transactionCount: number;
        transactions: import("./import.service").ParsedTransaction[];
        preview: import("./import.service").ParsedTransaction[];
        method: string;
        suggestedAccount: import("@database/entities").Account | {
            isNew: true;
            accountNumber?: string;
            bankName?: string;
            confidence?: number;
        };
    }>;
    confirmImport(userId: string, confirmDto: ConfirmImportDto): Promise<{
        importId: string;
        status: ImportStatus;
        totalRecords: number;
        successfulRecords: number;
        failedRecords: number;
        failedTransactions: {
            row?: number;
            code: string;
            message: string;
        }[];
    }>;
    getImportHistory(userId: string, query: GetImportHistoryDto): Promise<import("@database/entities").ImportLog[]>;
    getImportDetails(userId: string, importId: string): Promise<{
        importLog: import("@database/entities").ImportLog;
        transactions: import("@database/entities").Transaction[];
        sampleTransactions: import("@database/entities").Transaction[];
    }>;
    deleteImport(userId: string, importId: string): Promise<{
        message: string;
    }>;
}
