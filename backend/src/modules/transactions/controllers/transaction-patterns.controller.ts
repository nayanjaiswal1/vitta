import { Controller, Get, Post, Delete, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { TransactionPatternService } from '../transaction-pattern.service';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { Ownership } from '@common/decorators/ownership.decorator';
import { TransactionPattern } from '@database/entities';

@ApiTags('Transaction Patterns')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('transactions/patterns')
export class TransactionPatternsController {
  constructor(private readonly patternService: TransactionPatternService) {}

  @Get()
  @ApiOperation({ summary: 'Get all transaction patterns for the user' })
  async getPatterns(@CurrentUser('id') userId: string, @Query('activeOnly') activeOnly?: string) {
    return this.patternService.getUserPatterns(userId, activeOnly !== 'false');
  }

  @Post(':patternId/use')
  @Ownership(TransactionPattern, 'patternId')
  @ApiOperation({ summary: 'Mark a pattern as used (when user accepts suggestion)' })
  async markPatternUsed(@Param('patternId') patternId: string, @CurrentUser('id') userId: string) {
    await this.patternService.markPatternUsed(patternId, userId);
    return { success: true };
  }

  @Post(':patternId/disable')
  @Ownership(TransactionPattern, 'patternId')
  @ApiOperation({ summary: 'Disable a pattern' })
  async disablePattern(@Param('patternId') patternId: string, @CurrentUser('id') userId: string) {
    await this.patternService.disablePattern(patternId, userId);
    return { success: true };
  }

  @Delete(':patternId')
  @Ownership(TransactionPattern, 'patternId')
  @ApiOperation({ summary: 'Delete a pattern' })
  async deletePattern(@Param('patternId') patternId: string, @CurrentUser('id') userId: string) {
    await this.patternService.deletePattern(patternId, userId);
    return { success: true };
  }
}
