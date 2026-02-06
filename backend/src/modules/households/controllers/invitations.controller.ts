import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
  Request,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { HouseholdAdminGuard } from '../guards/household-admin.guard';
import { InvitationService } from '../services/invitation.service';
import { CreateInvitationDto } from '../dto/create-invitation.dto';

@ApiTags('Household Invitations')
@ApiBearerAuth()
@Controller()
export class InvitationsController {
  constructor(private readonly invitationService: InvitationService) {}

  // Nested route: POST /households/:householdId/invitations
  @Post('households/:householdId/invitations')
  @UseGuards(JwtAuthGuard, HouseholdAdminGuard)
  @ApiOperation({ summary: 'Create invitation' })
  @ApiResponse({ status: 201, description: 'Invitation created successfully' })
  @ApiResponse({ status: 403, description: 'Only admins can create invitations' })
  async createInvitation(
    @Param('householdId', ParseUUIDPipe) householdId: string,
    @Body() createInvitationDto: CreateInvitationDto,
    @Request() req,
  ) {
    const invitedBy = req.user.id;
    return this.invitationService.create(createInvitationDto, invitedBy, householdId);
  }

  // Nested route: GET /households/:householdId/invitations
  @Get('households/:householdId/invitations')
  @UseGuards(JwtAuthGuard, HouseholdAdminGuard)
  @ApiOperation({ summary: 'List household invitations' })
  @ApiResponse({ status: 200, description: 'Invitations retrieved successfully' })
  async listInvitations(@Param('householdId', ParseUUIDPipe) householdId: string, @Request() req) {
    const userId = req.user.id;
    return this.invitationService.findAll(householdId, userId);
  }

  // Top-level route: POST /invitations/:token/accept
  @Post('invitations/:token/accept')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Accept invitation' })
  @ApiResponse({ status: 200, description: 'Invitation accepted successfully' })
  @ApiResponse({ status: 400, description: 'Invalid or expired invitation' })
  async acceptInvitation(@Param('token') token: string, @Request() req) {
    const userId = req.user.id;
    return this.invitationService.accept(token, userId);
  }

  // Nested route: DELETE /households/:householdId/invitations/:id
  @Delete('households/:householdId/invitations/:id')
  @UseGuards(JwtAuthGuard, HouseholdAdminGuard)
  @ApiOperation({ summary: 'Revoke invitation' })
  @ApiResponse({ status: 200, description: 'Invitation revoked successfully' })
  @ApiResponse({ status: 403, description: 'Only admins can revoke invitations' })
  async revokeInvitation(
    @Param('householdId', ParseUUIDPipe) householdId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req,
  ) {
    const userId = req.user.id;
    await this.invitationService.revoke(id, userId, householdId);
    return { message: 'Invitation revoked successfully' };
  }

  // Top-level route: GET /invitations/:token (public)
  @Get('invitations/:token')
  @ApiOperation({ summary: 'Get invitation details (public)' })
  @ApiResponse({ status: 200, description: 'Invitation details retrieved' })
  @ApiResponse({ status: 404, description: 'Invitation not found' })
  async getInvitation(@Param('token') token: string) {
    return this.invitationService.findByToken(token);
  }
}
