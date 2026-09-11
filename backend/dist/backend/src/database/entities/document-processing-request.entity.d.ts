import { SoftDeletableEntity } from '../common/base.entity';
import { Account } from './account.entity';
import { DocumentProcessingResponse } from './document-processing-response.entity';
import { DocumentProcessingProvider, DocumentProcessingStatus } from './enums';
import { User } from './user.entity';
export declare class DocumentProcessingRequest extends SoftDeletableEntity {
    userId: string;
    user: User;
    fileName: string;
    originalFileName: string;
    filePath: string;
    fileSizeBytes: string;
    mimeType: string;
    fileHash: string | null;
    provider: DocumentProcessingProvider;
    status: DocumentProcessingStatus;
    accountId: string | null;
    account: Account | null;
    requestPayload: Record<string, unknown> | null;
    originalRequestId: string | null;
    originalRequest: DocumentProcessingRequest | null;
    retryAttempts: DocumentProcessingRequest[];
    responses: DocumentProcessingResponse[];
    retryCount: number;
    providerHistory: string[];
    errorMessage: string | null;
}
