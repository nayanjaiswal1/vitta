import { Request as ExpressRequest } from 'express';
import { UserSearchService } from './user-search.service';
import { UserConnectionService } from './user-connection.service';
import { InvitationsService } from '../invitations/invitations.service';
import { UserSearchDto, InviteUserDto } from './dto/user-search.dto';
type ConnectionType = string;
interface AuthenticatedRequest extends ExpressRequest {
    user: {
        id: string;
        [key: string]: unknown;
    };
}
export declare class UserSearchController {
    private readonly userSearchService;
    private readonly userConnectionService;
    private readonly invitationsService;
    constructor(userSearchService: UserSearchService, userConnectionService: UserConnectionService, invitationsService: InvitationsService);
    searchUsers(req: AuthenticatedRequest, searchDto: UserSearchDto): Promise<import("./dto/user-search.dto").UserSearchResultDto[]>;
    getConnections(req: AuthenticatedRequest): Promise<{
        connections: {
            id: string;
            user: {
                id: string;
                firstName: string;
                lastName: string;
                email: string;
                photoUrl: string;
            };
            status: import("../../database/entities").ConnectionStatus;
            since: Date;
        }[];
    }>;
    getConnectionRequests(req: any): Promise<{
        requests: {
            id: string;
            user: {
                id: string;
                firstName: string;
                lastName: string;
                email: string;
                photoUrl: string;
            };
            message: string;
            createdAt: Date;
        }[];
    }>;
    getSentRequests(req: any): Promise<{
        requests: {
            id: string;
            user: {
                id: string;
                firstName: string;
                lastName: string;
                email: string;
                photoUrl: string;
            };
            message: string;
            createdAt: Date;
        }[];
    }>;
    createConnection(req: any, body: {
        targetUserId: string;
        type: ConnectionType;
        message?: string;
    }): Promise<{
        success: boolean;
        connection: {
            id: string;
            status: import("../../database/entities").ConnectionStatus;
            createdAt: Date;
        };
    }>;
    acceptConnection(req: any, connectionId: string): Promise<{
        success: boolean;
        connection: {
            id: string;
            status: import("../../database/entities").ConnectionStatus;
            acceptedAt: Date;
        };
    }>;
    rejectConnection(req: any, connectionId: string): Promise<{
        success: boolean;
        message: string;
    }>;
    createInvitation(req: any, inviteDto: InviteUserDto): Promise<{
        success: boolean;
        invitation: {
            id: string;
            email: string;
            status: import("../../database/entities").InvitationStatus;
            kind: import("../../database/entities").InvitationKind;
            expiresAt: Date;
            createdAt: Date;
        };
    }>;
    getUserInvitations(req: any): Promise<{
        invitations: import("../../database/entities").Invitation[];
    }>;
    resendInvitation(req: any, invitationId: string): Promise<{
        success: boolean;
        invitation: {
            id: string;
            email: string;
            expiresAt: Date;
        };
    }>;
    cancelInvitation(req: any, invitationId: string): Promise<{
        success: boolean;
        message: string;
    }>;
}
export {};
