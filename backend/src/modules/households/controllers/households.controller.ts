import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  ForbiddenException,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { HouseholdMemberGuard } from '../guards/household-member.guard';
import { HouseholdAdminGuard } from '../guards/household-admin.guard';
import { HouseholdService } from '../services/household.service';
import { SpendingLimitService } from '../services/spending-limit.service';
import { AllowanceService } from '../services/allowance.service';
import { PrivacyService } from '../services/privacy.service';
import { CreateHouseholdDto } from '../dto/create-household.dto';
import { UpdateHouseholdDto } from '../dto/update-household.dto';
import { CreateAllowanceDto } from '../dto/create-allowance.dto';
import { UpdateAllowanceDto } from '../dto/update-allowance.dto';
import { CreatePrivacyRuleDto } from '../dto/create-privacy-rule.dto';
import { HouseholdRole } from '../entities/household-membership.entity';

@ApiTags('Households')
@ApiBearerAuth()
@Controller('households')
export class HouseholdsController {
  constructor(
    private readonly householdService: HouseholdService,
    private readonly spendingLimitService: SpendingLimitService,
    private readonly allowanceService: AllowanceService,
    private readonly privacyService: PrivacyService,
  ) {}

  // ==================== HOUSEHOLD CRUD ====================

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Create a new household' })
  @ApiResponse({ status: 201, description: 'Household created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  async createHousehold(@Body() createHouseholdDto: CreateHouseholdDto, @Request() req) {
    const userId = req.user.id;
    return this.householdService.create(createHouseholdDto, userId);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "List user's households" })
  @ApiResponse({ status: 200, description: 'Households retrieved successfully' })
  async listHouseholds(@Request() req) {
    const userId = req.user.id;
    return this.householdService.findAll(userId);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, HouseholdMemberGuard)
  @ApiOperation({ summary: 'Get household details' })
  @ApiResponse({ status: 200, description: 'Household retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Household not found' })
  async getHousehold(@Param('id', ParseUUIDPipe) id: string, @Request() req) {
    const userId = req.user.id;
    return this.householdService.findOne(id, userId);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, HouseholdAdminGuard)
  @ApiOperation({ summary: 'Update household' })
  @ApiResponse({ status: 200, description: 'Household updated successfully' })
  @ApiResponse({ status: 403, description: 'Only admins can update household' })
  async updateHousehold(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateHouseholdDto: UpdateHouseholdDto,
    @Request() req,
  ) {
    const userId = req.user.id;
    return this.householdService.update(id, userId, updateHouseholdDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, HouseholdMemberGuard)
  @ApiOperation({ summary: 'Delete household (owner only)' })
  @ApiResponse({ status: 200, description: 'Household deleted successfully' })
  @ApiResponse({ status: 403, description: 'Only the owner can delete household' })
  async deleteHousehold(@Param('id', ParseUUIDPipe) id: string, @Request() req) {
    const membership = req.membership;

    // Only owner can delete
    if (membership.role !== HouseholdRole.OWNER) {
      throw new ForbiddenException('Only the household owner can delete the household');
    }

    const userId = req.user.id;
    await this.householdService.delete(id, userId);
    return { message: 'Household deleted successfully' };
  }

  @Post(':id/transfer')
  @UseGuards(JwtAuthGuard, HouseholdMemberGuard)
  @ApiOperation({ summary: 'Transfer household ownership' })
  @ApiResponse({ status: 200, description: 'Ownership transferred successfully' })
  @ApiResponse({ status: 403, description: 'Only the owner can transfer ownership' })
  async transferOwnership(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('newOwnerId', ParseUUIDPipe) newOwnerId: string,
    @Request() req,
  ) {
    const membership = req.membership;

    // Only owner can transfer
    if (membership.role !== HouseholdRole.OWNER) {
      throw new ForbiddenException('Only the household owner can transfer ownership');
    }

    const userId = req.user.id;
    return this.householdService.transferOwnership(id, userId, newOwnerId);
  }

  @Get(':id/summary')
  @UseGuards(JwtAuthGuard, HouseholdMemberGuard)
  @ApiOperation({ summary: 'Get household financial summary' })
  @ApiResponse({ status: 200, description: 'Summary retrieved successfully' })
  async getHouseholdSummary(@Param('id', ParseUUIDPipe) id: string, @Request() req) {
    const userId = req.user.id;
    return this.householdService.getHouseholdSummary(id, userId);
  }

  // ==================== SPENDING LIMITS ====================
  // TODO: Update these endpoints to match actual service method signatures

  /* @Post(':householdId/spending-limits')
  @UseGuards(JwtAuthGuard, HouseholdAdminGuard)
  @ApiOperation({ summary: 'Create spending limit' })
  @ApiResponse({ status: 201, description: 'Spending limit created successfully' })
  async createSpendingLimit(
    @Param('householdId', ParseUUIDPipe) householdId: string,
    @Body() createDto: CreateSpendingLimitDto,
  ) {
    return this.spendingLimitService.createLimit(householdId, createDto);
  }

  @Get(':householdId/spending-limits')
  @UseGuards(JwtAuthGuard, HouseholdMemberGuard)
  @ApiOperation({ summary: 'List spending limits' })
  @ApiResponse({ status: 200, description: 'Spending limits retrieved successfully' })
  async listSpendingLimits(@Param('householdId', ParseUUIDPipe) householdId: string) {
    return this.spendingLimitService.getHouseholdLimits(householdId);
  }

  @Get(':householdId/spending-limits/:limitId')
  @UseGuards(JwtAuthGuard, HouseholdMemberGuard)
  @ApiOperation({ summary: 'Get spending limit details' })
  @ApiResponse({ status: 200, description: 'Spending limit retrieved successfully' })
  async getSpendingLimit(@Param('limitId', ParseUUIDPipe) limitId: string) {
    return this.spendingLimitService.getLimit(limitId);
  }

  @Patch(':householdId/spending-limits/:limitId')
  @UseGuards(JwtAuthGuard, HouseholdAdminGuard)
  @ApiOperation({ summary: 'Update spending limit' })
  @ApiResponse({ status: 200, description: 'Spending limit updated successfully' })
  async updateSpendingLimit(
    @Param('limitId', ParseUUIDPipe) limitId: string,
    @Body() updateDto: UpdateSpendingLimitDto,
  ) {
    return this.spendingLimitService.updateLimit(limitId, updateDto);
  }

  @Delete(':householdId/spending-limits/:limitId')
  @UseGuards(JwtAuthGuard, HouseholdAdminGuard)
  @ApiOperation({ summary: 'Delete spending limit' })
  @ApiResponse({ status: 200, description: 'Spending limit deleted successfully' })
  async deleteSpendingLimit(@Param('limitId', ParseUUIDPipe) limitId: string) {
    await this.spendingLimitService.deleteLimit(limitId);
    return { message: 'Spending limit deleted successfully' };
  }

  @Get(':householdId/spending-limits/:limitId/status')
  @UseGuards(JwtAuthGuard, HouseholdMemberGuard)
  @ApiOperation({ summary: 'Check spending limit status' })
  @ApiResponse({ status: 200, description: 'Spending status retrieved successfully' })
  async getSpendingStatus(@Param('limitId', ParseUUIDPipe) limitId: string) {
    return this.spendingLimitService.checkLimit(limitId);
  }

  */

  // ==================== ALLOWANCES ====================

  @Post(':householdId/allowances')
  @UseGuards(JwtAuthGuard, HouseholdAdminGuard)
  @ApiOperation({ summary: 'Create allowance' })
  @ApiResponse({ status: 201, description: 'Allowance created successfully' })
  async createAllowance(
    @Param('householdId', ParseUUIDPipe) householdId: string,
    @Body() createDto: CreateAllowanceDto,
    @Request() req,
  ) {
    const userId = req.user.id;
    return this.allowanceService.create(createDto, userId, householdId);
  }

  @Get(':householdId/allowances')
  @UseGuards(JwtAuthGuard, HouseholdMemberGuard)
  @ApiOperation({ summary: 'List allowances' })
  @ApiResponse({ status: 200, description: 'Allowances retrieved successfully' })
  async listAllowances(@Param('householdId', ParseUUIDPipe) householdId: string, @Request() req) {
    const userId = req.user.id;
    return this.allowanceService.findAll(householdId, userId);
  }

  @Get(':householdId/allowances/:allowanceId')
  @UseGuards(JwtAuthGuard, HouseholdMemberGuard)
  @ApiOperation({ summary: 'Get allowance details' })
  @ApiResponse({ status: 200, description: 'Allowance retrieved successfully' })
  async getAllowance(
    @Param('householdId', ParseUUIDPipe) householdId: string,
    @Param('allowanceId', ParseUUIDPipe) allowanceId: string,
    @Request() req,
  ) {
    const userId = req.user.id;
    const allowances = await this.allowanceService.findAll(householdId, userId);
    const allowance = allowances.find((a) => a.id === allowanceId);
    if (!allowance) {
      throw new ForbiddenException('Allowance not found');
    }
    return allowance;
  }

  @Patch(':householdId/allowances/:allowanceId')
  @UseGuards(JwtAuthGuard, HouseholdAdminGuard)
  @ApiOperation({ summary: 'Update allowance' })
  @ApiResponse({ status: 200, description: 'Allowance updated successfully' })
  async updateAllowance(
    @Param('householdId', ParseUUIDPipe) householdId: string,
    @Param('allowanceId', ParseUUIDPipe) allowanceId: string,
    @Body() updateDto: UpdateAllowanceDto,
    @Request() req,
  ) {
    const userId = req.user.id;
    return this.allowanceService.update(allowanceId, updateDto, userId, householdId);
  }

  @Delete(':householdId/allowances/:allowanceId')
  @UseGuards(JwtAuthGuard, HouseholdAdminGuard)
  @ApiOperation({ summary: 'Delete allowance' })
  @ApiResponse({ status: 200, description: 'Allowance deleted successfully' })
  async deleteAllowance(
    @Param('householdId', ParseUUIDPipe) householdId: string,
    @Param('allowanceId', ParseUUIDPipe) allowanceId: string,
    @Request() req,
  ) {
    const userId = req.user.id;
    await this.allowanceService.delete(allowanceId, userId, householdId);
    return { message: 'Allowance deleted successfully' };
  }

  // ==================== PRIVACY RULES ====================

  @Post(':householdId/privacy-rules')
  @UseGuards(JwtAuthGuard, HouseholdMemberGuard)
  @ApiOperation({ summary: 'Create privacy rule' })
  @ApiResponse({ status: 201, description: 'Privacy rule created successfully' })
  async createPrivacyRule(
    @Param('householdId', ParseUUIDPipe) householdId: string,
    @Body() createDto: CreatePrivacyRuleDto,
    @Request() req,
  ) {
    const userId = req.user.id;
    return this.privacyService.createOrUpdate(createDto, userId, householdId);
  }
}
