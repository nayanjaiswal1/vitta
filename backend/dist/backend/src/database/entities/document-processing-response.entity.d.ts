import { BaseEntity } from '../common/base.entity';
import { DocumentProcessingProvider } from './enums';
import { DocumentProcessingRequest } from './document-processing-request.entity';
import { User } from './user.entity';
export declare class DocumentProcessingResponse extends BaseEntity {
    requestId: string;
    request: DocumentProcessingRequest;
    provider: DocumentProcessingProvider;
    responsePayload: Record<string, unknown>;
    extractedData: Record<string, unknown>;
    documentSummary: Record<string, unknown> | null;
    fieldProvenance: Record<string, unknown> | null;
    userEditedData: Record<string, unknown> | null;
    wasEdited: boolean;
    editedFields: string[];
    editedAt: Date | null;
    editedByUserId: string | null;
    editedByUser: User | null;
    confidence: number | null;
    processingTimeMs: number | null;
    tokensUsed: number | null;
    processingCost: number;
    reviewRequired: boolean;
    errorMessage: string | null;
    completedAt: Date | null;
}
