import { BaseEntity } from '../common/base.entity';
import { ImportSourceKind, ImportStatus } from './enums';
import { User } from './user.entity';
export declare class ImportLog extends BaseEntity {
    userId: string;
    user: User;
    fileName: string;
    sourceKind: ImportSourceKind;
    fileSizeBytes: string | null;
    filePath: string | null;
    status: ImportStatus;
    totalRecords: number;
    successfulRecords: number;
    failedRecords: number;
    duplicateRecords: number;
    errors: Array<{
        row?: number;
        code: string;
        message: string;
    }> | null;
    metadata: Record<string, unknown> | null;
    startedAt: Date | null;
    completedAt: Date | null;
}
