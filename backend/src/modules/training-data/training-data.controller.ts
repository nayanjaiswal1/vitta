import {
  Controller,
  Get,
  Post,
  Delete,
  Query,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { TrainingDataService, TrainingDataFilters } from './training-data.service';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { RolesGuard } from '@common/guards/roles.guard';
import { Roles } from '@common/decorators/roles.decorator';
import { UserRole } from '@database/entities/user.entity';

@ApiTags('Training Data')
@Controller('training-data')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TrainingDataController {
  constructor(private readonly trainingDataService: TrainingDataService) {}

  /**
   * Export training data for ML model training
   * Admin only
   */
  @Get('export')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Export training data (Admin only)',
    description: `
      Export bank statement training data in JSONL format for ML model training.
      Includes raw PDF text, AI extractions, and user corrections.
      Only exports data with user consent.
    `,
  })
  @ApiQuery({ name: 'qualityLevel', required: false, enum: ['low', 'medium', 'high', 'gold'] })
  @ApiQuery({ name: 'minConfidence', required: false, type: Number, example: 80 })
  @ApiQuery({ name: 'dateFrom', required: false, type: String, example: '2024-01-01' })
  @ApiQuery({ name: 'dateTo', required: false, type: String, example: '2024-12-31' })
  @ApiQuery({ name: 'bankName', required: false, type: String, example: 'HDFC' })
  @ApiQuery({ name: 'extractionMethod', required: false, enum: ['regex', 'ai', 'gemini', 'ocr'] })
  @ApiQuery({ name: 'isValidForTraining', required: false, type: Boolean })
  @ApiQuery({ name: 'wasEdited', required: false, type: Boolean, description: 'Only user-corrected data' })
  @ApiResponse({
    status: 200,
    description: 'Training data exported successfully',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          input: {
            type: 'object',
            properties: {
              rawText: { type: 'string' },
              tables: { type: 'object' },
              metadata: { type: 'object' },
            },
          },
          output: { type: 'object', description: 'AI extracted transactions' },
          groundTruth: { type: 'object', description: 'User-corrected data (if available)' },
          metadata: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              bankName: { type: 'string' },
              confidence: { type: 'number' },
              wasEdited: { type: 'boolean' },
            },
          },
        },
      },
    },
  })
  async exportTrainingData(
    @Query('qualityLevel') qualityLevel?: 'low' | 'medium' | 'high' | 'gold',
    @Query('minConfidence') minConfidence?: number,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
    @Query('bankName') bankName?: string,
    @Query('extractionMethod') extractionMethod?: string,
    @Query('isValidForTraining') isValidForTraining?: boolean,
    @Query('wasEdited') wasEdited?: boolean,
  ) {
    const filters: TrainingDataFilters = {
      qualityLevel,
      minConfidence: minConfidence ? Number(minConfidence) : undefined,
      dateFrom: dateFrom ? new Date(dateFrom) : undefined,
      dateTo: dateTo ? new Date(dateTo) : undefined,
      bankName,
      extractionMethod,
      isValidForTraining:
        isValidForTraining !== undefined ? Boolean(isValidForTraining) : undefined,
      wasEdited: wasEdited !== undefined ? Boolean(wasEdited) : undefined,
    };

    return await this.trainingDataService.exportTrainingData(filters);
  }

  /**
   * Get training data statistics
   * Admin only
   */
  @Get('statistics')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Get training data statistics (Admin only)',
    description: 'Get statistics about stored training data',
  })
  @ApiResponse({
    status: 200,
    description: 'Statistics retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        totalRecords: { type: 'number' },
        byQuality: { type: 'object' },
        byMethod: { type: 'object' },
        byBank: { type: 'object' },
        averageConfidence: { type: 'number' },
        editedRecords: { type: 'number' },
        validForTraining: { type: 'number' },
      },
    },
  })
  async getStatistics() {
    return await this.trainingDataService.getStatistics();
  }

  /**
   * Update training validity for specific records
   * Admin only
   */
  @Post('update-validity')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Mark records as valid/invalid for training (Admin only)',
    description: 'Manually mark specific records as suitable or unsuitable for ML training',
  })
  @ApiResponse({
    status: 200,
    description: 'Records updated successfully',
  })
  async updateTrainingValidity(
    @Body() body: {
      ids: string[];
      isValid: boolean;
    },
  ) {
    await this.trainingDataService.updateTrainingValidity(body.ids, body.isValid);

    return {
      success: true,
      message: `Updated ${body.ids.length} records, isValidForTraining=${body.isValid}`,
    };
  }

  /**
   * Delete low quality training data
   * Admin only
   */
  @Delete('cleanup')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Delete low quality training data (Admin only)',
    description: 'Remove training data below a confidence threshold (keeps user-edited data)',
  })
  @ApiQuery({
    name: 'minConfidence',
    required: false,
    type: Number,
    example: 50,
    description: 'Delete records below this confidence level (default: 50)',
  })
  @ApiResponse({
    status: 200,
    description: 'Low quality data deleted successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        deletedCount: { type: 'number' },
        message: { type: 'string' },
      },
    },
  })
  async deleteLowQualityData(@Query('minConfidence') minConfidence?: number) {
    const deletedCount = await this.trainingDataService.deleteLowQualityData(
      minConfidence ? Number(minConfidence) : 50,
    );

    return {
      success: true,
      deletedCount,
      message: `Deleted ${deletedCount} low quality records`,
    };
  }
}
