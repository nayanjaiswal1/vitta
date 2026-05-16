import { Controller, Post, Get, Body, Param, UseGuards, Request } from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { UserSearchService } from './user-search.service';
import { UserConnectionService } from './user-connection.service';
import { InvitationsService } from '../invitations/invitations.service';
import { UserSearchDto, InviteUserDto } from './dto/user-search.dto';
// TODO: ConnectionType removed from entities
type ConnectionType = string;

interface AuthenticatedRequest extends ExpressRequest {
  user: { id: string; [key: string]: unknown };
}

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UserSearchController {
  constructor(
    private readonly userSearchService: UserSearchService,
    private readonly userConnectionService: UserConnectionService,
    private readonly invitationsService: InvitationsService,
  ) {}

  @Post('search')
  async searchUsers(@Request() req: AuthenticatedRequest, @Body() searchDto: UserSearchDto) {
    const userId = req.user.id;
    return this.userSearchService.searchUsers(userId, searchDto);
  }

  @Get('connections')
  async getConnections(@Request() req: AuthenticatedRequest) {
    const userId = req.user.id;
    const connections = await this.userConnectionService.getConnections(userId);

    return {
      connections: connections.map((conn) => {
        const connectedUser = conn.userIdLow === userId ? conn.userHigh : conn.userLow;
        return {
          id: conn.id,
          user: connectedUser
            ? {
                id: connectedUser.id,
                firstName: connectedUser.firstName,
                lastName: connectedUser.lastName,
                email: connectedUser.email,
                photoUrl: connectedUser.photoUrl,
              }
            : null,
          status: conn.status,
          since: conn.acceptedAt,
        };
      }),
    };
  }

  @Get('connections/requests')
  async getConnectionRequests(@Request() req: any) {
    const userId = req.user.id;
    const requests = await this.userConnectionService.getConnectionRequests(userId);

    return {
      requests: requests.map((conn) => {
        // The requester is the user who initiated the connection (not the current user)
        const requester = conn.initiatedByUserId === conn.userIdLow ? conn.userLow : conn.userHigh;
        return {
          id: conn.id,
          user: requester
            ? {
                id: requester.id,
                firstName: requester.firstName,
                lastName: requester.lastName,
                email: requester.email,
                photoUrl: requester.photoUrl,
              }
            : null,
          message: conn.message,
          createdAt: conn.createdAt,
        };
      }),
    };
  }

  @Get('connections/sent')
  async getSentRequests(@Request() req: any) {
    const userId = req.user.id;
    const requests = await this.userConnectionService.getSentRequests(userId);

    return {
      requests: requests.map((conn) => {
        // The target is the other user (not the initiator/current user)
        const targetUser = conn.initiatedByUserId === conn.userIdLow ? conn.userHigh : conn.userLow;
        return {
          id: conn.id,
          user: targetUser
            ? {
                id: targetUser.id,
                firstName: targetUser.firstName,
                lastName: targetUser.lastName,
                email: targetUser.email,
                photoUrl: targetUser.photoUrl,
              }
            : null,
          message: conn.message,
          createdAt: conn.createdAt,
        };
      }),
    };
  }

  @Post('connections')
  async createConnection(
    @Request() req: any,
    @Body() body: { targetUserId: string; type: ConnectionType; message?: string },
  ) {
    const userId = req.user.id;
    const connection = await this.userConnectionService.createConnection(
      userId,
      body.targetUserId,
      body.type,
      body.message,
    );

    return {
      success: true,
      connection: {
        id: connection.id,
        status: connection.status,
        createdAt: connection.createdAt,
      },
    };
  }

  @Post('connections/:connectionId/accept')
  async acceptConnection(@Request() req: any, @Param('connectionId') connectionId: string) {
    const userId = req.user.id;
    const connection = await this.userConnectionService.acceptConnection(connectionId, userId);

    return {
      success: true,
      connection: {
        id: connection.id,
        status: connection.status,
        acceptedAt: connection.acceptedAt,
      },
    };
  }

  @Post('connections/:connectionId/reject')
  async rejectConnection(@Request() req: any, @Param('connectionId') connectionId: string) {
    const userId = req.user.id;
    await this.userConnectionService.rejectConnection(connectionId, userId);

    return {
      success: true,
      message: 'Connection request rejected',
    };
  }

  @Post('invitations')
  async createInvitation(@Request() req: any, @Body() inviteDto: InviteUserDto) {
    const userId = req.user.id;
    const invitation = await this.invitationsService.create(userId, inviteDto);

    return {
      success: true,
      invitation: {
        id: invitation.id,
        email: invitation.email,
        status: invitation.status,
        kind: invitation.kind,
        expiresAt: invitation.expiresAt,
        createdAt: invitation.createdAt,
      },
    };
  }

  @Get('invitations')
  async getUserInvitations(@Request() req: any) {
    const userId = req.user.id;
    const invitations = await this.invitationsService.getUserInvitations(userId);

    return { invitations };
  }

  @Post('invitations/:invitationId/resend')
  async resendInvitation(@Request() req: any, @Param('invitationId') invitationId: string) {
    const userId = req.user.id;
    const invitation = await this.invitationsService.resendInvitation(invitationId, userId);

    return {
      success: true,
      invitation: {
        id: invitation.id,
        email: invitation.email,
        expiresAt: invitation.expiresAt,
      },
    };
  }

  @Post('invitations/:invitationId/cancel')
  async cancelInvitation(@Request() req: any, @Param('invitationId') invitationId: string) {
    const userId = req.user.id;
    await this.invitationsService.cancelInvitation(invitationId, userId);

    return {
      success: true,
      message: 'Invitation cancelled',
    };
  }
}
