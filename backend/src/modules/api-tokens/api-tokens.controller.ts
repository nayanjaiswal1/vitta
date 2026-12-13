import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { User } from '@database/entities';
import { ApiTokensService } from './api-tokens.service';
import {
  BulkDeleteApiTokensDto,
  CreateApiTokenDto,
  UpdateApiTokenDto,
  ApiTokenResponseDto,
} from './dto/api-token.dto';

@ApiTags('API Tokens')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api-tokens')
export class ApiTokensController {
  constructor(private readonly apiTokensService: ApiTokensService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new API token' })
  @ApiResponse({ status: 201, description: 'Token created successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async create(
    @CurrentUser() user: User,
    @Body() dto: CreateApiTokenDto,
  ): Promise<ApiTokenResponseDto> {
    const token = await this.apiTokensService.create(user.id, dto);
    return {
      id: token.id,
      name: token.name,
      token: (token as any).rawToken, // raw token shown only on creation
      tokenPrefix: token.tokenPrefix,
      scopes: token.scopes,
      expiresAt: token.expiresAt,
      isActive: token.revokedAt === null,
      lastUsedAt: token.lastUsedAt,
      createdAt: token.createdAt,
    };
  }

  @Get()
  @ApiOperation({ summary: 'List all API tokens for current user' })
  @ApiResponse({ status: 200, description: 'Tokens retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async findAll(@CurrentUser() user: User): Promise<ApiTokenResponseDto[]> {
    const tokens = await this.apiTokensService.findAllByUser(user.id);
    return tokens.map((token) => ({
      id: token.id,
      name: token.name,
      tokenPrefix: token.tokenPrefix,
      scopes: token.scopes,
      expiresAt: token.expiresAt,
      isActive: token.revokedAt === null,
      lastUsedAt: token.lastUsedAt,
      createdAt: token.createdAt,
    }));
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get API token statistics' })
  @ApiResponse({ status: 200, description: 'Stats retrieved successfully' })
  async getStats(@CurrentUser() user: User) {
    return this.apiTokensService.getStats(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific API token' })
  @ApiResponse({ status: 200, description: 'Token retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Token not found' })
  async findOne(@CurrentUser() user: User, @Param('id') id: string) {
    const token = await this.apiTokensService.findOne(id, user.id);
    return {
      id: token.id,
      name: token.name,
      tokenPrefix: token.tokenPrefix,
      scopes: token.scopes,
      expiresAt: token.expiresAt,
      isActive: token.revokedAt === null,
      lastUsedAt: token.lastUsedAt,
      createdAt: token.createdAt,
    };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an API token' })
  @ApiResponse({ status: 200, description: 'Token updated successfully' })
  @ApiResponse({ status: 404, description: 'Token not found' })
  async update(@CurrentUser() user: User, @Param('id') id: string, @Body() dto: UpdateApiTokenDto) {
    const token = await this.apiTokensService.update(id, user.id, dto);
    return {
      id: token.id,
      name: token.name,
      tokenPrefix: token.tokenPrefix,
      scopes: token.scopes,
      expiresAt: token.expiresAt,
      isActive: token.revokedAt === null,
      lastUsedAt: token.lastUsedAt,
      createdAt: token.createdAt,
    };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an API token' })
  @ApiResponse({ status: 204, description: 'Token deleted successfully' })
  @ApiResponse({ status: 404, description: 'Token not found' })
  async delete(@CurrentUser() user: User, @Param('id') id: string) {
    await this.apiTokensService.delete(id, user.id);
  }

  @Post('bulk-delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete several API tokens at once' })
  @ApiResponse({ status: 200, description: 'Tokens deleted' })
  async deleteMany(@CurrentUser() user: User, @Body() dto: BulkDeleteApiTokensDto) {
    return { deleted: await this.apiTokensService.deleteMany(dto.ids, user.id) };
  }

  @Post('revoke-all')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke all active API tokens' })
  @ApiResponse({ status: 200, description: 'Tokens revoked' })
  async revokeAll(@CurrentUser() user: User) {
    return { revoked: await this.apiTokensService.revokeAll(user.id) };
  }

  @Post(':id/revoke')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke an API token' })
  @ApiResponse({ status: 200, description: 'Token revoked successfully' })
  @ApiResponse({ status: 404, description: 'Token not found' })
  async revoke(@CurrentUser() user: User, @Param('id') id: string) {
    await this.apiTokensService.revoke(id, user.id);
    return { message: 'Token revoked successfully' };
  }
}
