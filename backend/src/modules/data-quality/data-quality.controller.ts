import { Controller, Get, Post, Body, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import {
  DataQualityService,
  CategorizationMetrics,
  CategoryMetrics,
  ValidationResult,
} from './data-quality.service';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';

class ValidateTransactionDto {
  amount: number;
  date: string;
  description: string;
  category?: string;
}

@ApiTags('Data Quality')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('data-quality')
export class DataQualityController {
  constructor(private readonly dataQualityService: DataQualityService) {}

  @Get('metrics')
  @ApiOperation({ summary: 'Get categorization metrics for the user' })
  getMetrics(@CurrentUser('id') userId: string): Promise<CategorizationMetrics> {
    return this.dataQualityService.getMetrics(userId);
  }

  @Get('metrics/by-category')
  @ApiOperation({ summary: 'Get categorization metrics broken down by category' })
  getMetricsByCategory(@CurrentUser('id') userId: string): Promise<CategoryMetrics[]> {
    return this.dataQualityService.getMetricsByCategory(userId);
  }

  @Post('validate')
  @ApiOperation({ summary: 'Validate transaction data before import' })
  async validateTransaction(@Body() dto: ValidateTransactionDto): Promise<ValidationResult> {
    return this.dataQualityService.validateTransactionWithCategory(dto);
  }
}
