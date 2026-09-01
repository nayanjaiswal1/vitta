import { BaseEntity } from '../common/base.entity';
import { DocumentProcessingRequest } from './document-processing-request.entity';
import { DocumentProcessingResponse } from './document-processing-response.entity';
import { DocumentReviewStatus } from './enums';
import { User } from './user.entity';
export declare class DocumentProcessingReview extends BaseEntity {
    requestId: string;
    request: DocumentProcessingRequest;
    responseId: string;
    response: DocumentProcessingResponse;
    userId: string;
    user: User;
    status: DocumentReviewStatus;
    reason: string;
    priority: string | null;
    resolutionNotes: string | null;
    resolvedByUserId: string | null;
    resolvedByUser: User | null;
    resolvedAt: Date | null;
}
