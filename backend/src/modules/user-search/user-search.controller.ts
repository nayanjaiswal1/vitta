import { Controller, Post, Get, Body, Param, UseGuards, Request } from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { UserSearchService } from './user-search.service';
import { UserConnectionService } from './user-connection.service';
import { InvitationsService } from '../invitations/invitations.service';
import { UserSearchDto, InviteUserDto } from './dto/user-search.dto';
import { ConnectionType } from '@database/entities';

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
        const connectedUser = conn.userId === userId ? conn.connectedUser : conn.user;
        return {
          id: conn.id,
          user: {
            id: connectedUser.id,
            firstName: connectedUser.firstName,
            lastName: connectedUser.lastName,
            email: connectedUser.email,
            photo: connectedUser.photo,
          },
          connectionType: conn.type,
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
      requests: requests.map((req) => ({
        id: req.id,
        user: {
          id: req.user.id,
          firstName: req.user.firstName,
          lastName: req.user.lastName,
          email: req.user.email,
          photo: req.user.photo,
        },
        message: req.message,
        type: req.type,
        createdAt: req.createdAt,
      })),
    };
  }

  @Get('connections/sent')
  async getSentRequests(@Request() req: any) {
    const userId = req.user.id;
    const requests = await this.userConnectionService.getSentRequests(userId);

    return {
      requests: requests.map((req) => ({
        id: req.id,
        user: {
          id: req.connectedUser.id,
          firstName: req.connectedUser.firstName,
          lastName: req.connectedUser.lastName,
          email: req.connectedUser.email,
          photo: req.connectedUser.photo,
        },
        message: req.message,
        type: req.type,
        createdAt: req.createdAt,
      })),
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
        type: invitation.type,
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
