import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { CategoryKind, JobKind } from '@database/entities';
import { AiService } from '../ai/ai.service';
import { JobMonitorService } from '../job-monitor/job-monitor.service';
import { RecalibrationAction } from './dto/recalibration.dto';
import { CategoryRecalibrationJobData } from './category-recalibration.processor';

@ApiTags('Categories')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('categories')
export class CategoriesController {
  constructor(
    private readonly categoriesService: CategoriesService,
    private readonly aiService: AiService,
    private readonly jobMonitorService: JobMonitorService,
    @InjectQueue('category-recalibration')
    private readonly recalibrationQueue: Queue<CategoryRecalibrationJobData>,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new category' })
  @ApiResponse({ status: 201, description: 'Category created successfully' })
  create(@CurrentUser('id') userId: string, @Body() createDto: CreateCategoryDto) {
    return this.categoriesService.create(userId, createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all categories' })
  @ApiResponse({ status: 200, description: 'Categories retrieved successfully' })
  findAll(
    @CurrentUser('id') userId: string,
    @Query('includeDefault') includeDefault?: boolean,
    @Query('search') search?: string,
    @Query('type') type?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.categoriesService.findAll(userId, { includeDefault, search, type, limit, offset });
  }

  @Get('tree')
  @ApiOperation({ summary: 'Get categories as a tree structure' })
  findTree(@CurrentUser('id') userId: string) {
    return this.categoriesService.findTree(userId);
  }

  @Get('type/:type')
  @ApiOperation({ summary: 'Get categories by type' })
  findByType(@CurrentUser('id') userId: string, @Param('type') type: CategoryKind) {
    return this.categoriesService.findByType(userId, type);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a category by ID' })
  findOne(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.categoriesService.findOne(id, userId);
  }

  @Get(':id/usage')
  @ApiOperation({
    summary: "What's currently attached to a category (blocks deletion if non-zero)",
  })
  async getUsage(@Param('id') id: string, @CurrentUser('id') userId: string) {
    await this.categoriesService.findOne(id, userId); // ownership check
    return this.categoriesService.getCategoryUsage(id);
  }

  @Get(':id/descendants')
  @ApiOperation({ summary: 'Get all descendant categories' })
  getDescendants(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.categoriesService.getDescendants(id, userId);
  }

  @Get(':id/ancestors')
  @ApiOperation({ summary: 'Get all ancestor categories' })
  getAncestors(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.categoriesService.getAncestors(id, userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a category' })
  update(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() updateDto: UpdateCategoryDto,
  ) {
    return this.categoriesService.update(id, userId, updateDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a category' })
  remove(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.categoriesService.remove(id, userId);
  }

  // NEW: Merge categories
  @Post('merge')
  @ApiOperation({ summary: 'Merge multiple categories into one' })
  @ApiResponse({ status: 200, description: 'Categories merged successfully' })
  merge(
    @CurrentUser('id') userId: string,
    @Body() mergeDto: { primaryId: string; secondaryIds: string[] },
  ) {
    return this.categoriesService.merge(mergeDto.primaryId, mergeDto.secondaryIds, userId);
  }

  // NEW: AI category recalibration — analyze the user's own categories for duplicate
  // merges, tree/parent fixes, and icon fixes. Read-only.
  @Post('recalibrate/analyze')
  @ApiOperation({
    summary: "AI pass over the user's categories: suggest merges, tree fixes, and icon fixes",
  })
  @ApiResponse({ status: 200, description: 'Suggestions generated' })
  analyzeRecalibration(@CurrentUser('id') userId: string) {
    return this.aiService.analyzeCategories(userId);
  }

  // NEW: Apply approved recalibration suggestions as a background job.
  @Post('recalibrate/apply')
  @ApiOperation({ summary: 'Apply approved recalibration suggestions (runs as a background job)' })
  @ApiResponse({ status: 200, description: 'Job queued' })
  async applyRecalibration(
    @CurrentUser('id') userId: string,
    @Body() body: { actions: RecalibrationAction[] },
  ) {
    if (!body?.actions?.length) {
      throw new BadRequestException('No actions provided');
    }

    // Create the trackable job row first so its id can be reused as the Bull job id —
    // same pattern as document processing's admin-tracked jobs.
    const monitorJob = await this.jobMonitorService.createJob(
      JobKind.CATEGORY_RECALIBRATION,
      userId,
      { actionCount: body.actions.length },
    );

    const job = await this.recalibrationQueue.add(
      'apply-recalibration',
      { userId, actions: body.actions },
      { jobId: monitorJob.id },
    );

    return {
      success: true,
      message: 'Recalibration queued',
      jobId: job.id,
      status: 'queued',
    };
  }

  // NEW: Poll a queued recalibration job's status/result.
  @Get('recalibrate/job/:jobId')
  @ApiOperation({ summary: 'Get recalibration job status/result' })
  @ApiResponse({ status: 200, description: 'Job status retrieved' })
  async getRecalibrationJobStatus(
    @CurrentUser('id') userId: string,
    @Param('jobId') jobId: string,
  ) {
    const job = await this.recalibrationQueue.getJob(jobId);

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    // Ownership check: do not leak another user's job result. Respond as if the job does
    // not exist so we don't disclose its existence.
    if (job.data?.userId !== userId) {
      throw new NotFoundException('Job not found');
    }

    const state = await job.getState();
    const progress = job.progress();
    const result = job.returnvalue;
    const failedReason = job.failedReason;

    return { id: job.id, status: state, progress, result, failedReason };
  }

  // NEW: Archive category
  @Post(':id/archive')
  @ApiOperation({ summary: 'Archive a category' })
  archive(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.categoriesService.archive(id, userId);
  }

  // NEW: Unarchive category
  @Post(':id/unarchive')
  @ApiOperation({ summary: 'Unarchive a category' })
  unarchive(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.categoriesService.unarchive(id, userId);
  }

  // NEW: Get usage statistics
  @Get('stats/usage')
  @ApiOperation({ summary: 'Get category usage statistics' })
  getUsageStats(@CurrentUser('id') userId: string) {
    return this.categoriesService.getUsageStats(userId);
  }

  // NEW: Get archived categories
  @Get('archived/list')
  @ApiOperation({ summary: 'Get all archived categories' })
  getArchived(@CurrentUser('id') userId: string) {
    return this.categoriesService.getArchived(userId);
  }

  // NEW: Hide a default category
  @Post(':id/hide')
  @ApiOperation({ summary: 'Hide a default category from view' })
  hideCategory(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.categoriesService.hideCategory(id, userId);
  }

  // NEW: Show a hidden category
  @Post(':id/show')
  @ApiOperation({ summary: 'Show a hidden category' })
  showCategory(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.categoriesService.showCategory(id, userId);
  }

  // NEW: Get hidden categories
  @Get('hidden/list')
  @ApiOperation({ summary: 'Get all hidden categories' })
  getHiddenCategories(@CurrentUser('id') userId: string) {
    return this.categoriesService.getHiddenCategories(userId);
  }
}
