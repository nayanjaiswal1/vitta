import {
  Controller,
  Get,
  Patch,
  Delete,
  Post,
  Param,
  Body,
  UseGuards,
  Request,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { HouseholdMemberGuard } from '../guards/household-member.guard';
import { HouseholdAdminGuard } from '../guards/household-admin.guard';
import { MembershipService } from '../services/membership.service';
import { UpdateMemberDto } from '../dto/update-member.dto';

@ApiTags('Household Members')
@ApiBearerAuth()
@Controller('households/:householdId/members')
export class MembersController {
  constructor(private readonly membershipService: MembershipService) {}

  @Get()
  @UseGuards(JwtAuthGuard, HouseholdMemberGuard)
  @ApiOperation({ summary: 'List household members' })
  @ApiResponse({ status: 200, description: 'Members retrieved successfully' })
  async listMembers(@Param('householdId', ParseUUIDPipe) householdId: string, @Request() req) {
    const userId = req.user.id;
    return this.membershipService.findAll(householdId, userId);
  }

  @Get(':memberId')
  @UseGuards(JwtAuthGuard, HouseholdMemberGuard)
  @ApiOperation({ summary: 'Get member details' })
  @ApiResponse({ status: 200, description: 'Member retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Member not found' })
  async getMember(
    @Param('householdId', ParseUUIDPipe) householdId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Request() req,
  ) {
    const userId = req.user.id;
    return this.membershipService.findOne(householdId, memberId, userId);
  }

  @Patch(':memberId')
  @UseGuards(JwtAuthGuard, HouseholdAdminGuard)
  @ApiOperation({ summary: 'Update member role' })
  @ApiResponse({ status: 200, description: 'Member updated successfully' })
  @ApiResponse({ status: 403, description: 'Only admins can update members' })
  async updateMember(
    @Param('householdId', ParseUUIDPipe) householdId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Body() updateMemberDto: UpdateMemberDto,
    @Request() req,
  ) {
    const userId = req.user.id;
    // UpdateMemberDto extends UpdateMemberRoleDto, so this is compatible
    return this.membershipService.updateRole(householdId, memberId, userId, updateMemberDto as any);
  }

  @Delete(':memberId')
  @UseGuards(JwtAuthGuard, HouseholdAdminGuard)
  @ApiOperation({ summary: 'Remove member from household' })
  @ApiResponse({ status: 200, description: 'Member removed successfully' })
  @ApiResponse({ status: 403, description: 'Only admins can remove members' })
  async removeMember(
    @Param('householdId', ParseUUIDPipe) householdId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Request() req,
  ) {
    const userId = req.user.id;
    await this.membershipService.remove(householdId, memberId, userId);
    return { message: 'Member removed successfully' };
  }

  @Post('leave')
  @UseGuards(JwtAuthGuard, HouseholdMemberGuard)
  @ApiOperation({ summary: 'Leave household' })
  @ApiResponse({ status: 200, description: 'Left household successfully' })
  async leaveHousehold(@Param('householdId', ParseUUIDPipe) householdId: string, @Request() req) {
    const userId = req.user.id;
    await this.membershipService.leave(householdId, userId);
    return { message: 'Left household successfully' };
  }

  @Patch(':memberId/suspend')
  @UseGuards(JwtAuthGuard, HouseholdAdminGuard)
  @ApiOperation({ summary: 'Suspend member' })
  @ApiResponse({ status: 200, description: 'Member suspended successfully' })
  @ApiResponse({ status: 403, description: 'Only admins can suspend members' })
  async suspendMember(
    @Param('householdId', ParseUUIDPipe) householdId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Request() req,
  ) {
    const userId = req.user.id;
    return this.membershipService.suspend(householdId, memberId, userId, 'Suspended by admin');
  }

  @Patch(':memberId/unsuspend')
  @UseGuards(JwtAuthGuard, HouseholdAdminGuard)
  @ApiOperation({ summary: 'Unsuspend member' })
  @ApiResponse({ status: 200, description: 'Member unsuspended successfully' })
  @ApiResponse({ status: 403, description: 'Only admins can unsuspend members' })
  async unsuspendMember(
    @Param('householdId', ParseUUIDPipe) householdId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Request() req,
  ) {
    const userId = req.user.id;
    return this.membershipService.unsuspend(householdId, memberId, userId);
  }
}
