import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { TransactionPatternService } from '../transaction-pattern.service';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';

@ApiTags('Transaction Suggestions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('transactions/suggestions')
export class TransactionSuggestionsController {
  constructor(private readonly patternService: TransactionPatternService) {}

  @Get('search')
  @ApiOperation({ summary: 'Get transaction pattern suggestions based on description' })
  async getSuggestions(
    @CurrentUser('id') userId: string,
    @Query('q') description: string,
    @Query('limit') limit?: number,
  ) {
    if (!description) {
      return [];
    }
    return this.patternService.getSuggestions(userId, description, limit ? +limit : 5);
  }
}
