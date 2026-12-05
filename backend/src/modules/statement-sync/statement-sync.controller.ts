import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { Response } from 'express';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { JobKind } from '@database/entities';
import { JobMonitorService } from '../job-monitor/job-monitor.service';
import { STATEMENT_SYNC_QUEUE, StatementSyncApplyJobData } from './statement-sync.processor';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { BlockDemo } from '@common/decorators/block-demo.decorator';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { StatementSyncService } from './statement-sync.service';
import { StatementUploadsService } from './statement-uploads.service';
import { ApplyStatementSyncDto } from './dto/apply-statement-sync.dto';
import { buildTemplateWorkbook } from './statement-format';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

@ApiTags('Statement Sync')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('statement-sync')
export class StatementSyncController {
  constructor(
    private readonly statementSyncService: StatementSyncService,
    private readonly statementUploadsService: StatementUploadsService,
    private readonly jobMonitorService: JobMonitorService,
    @InjectQueue(STATEMENT_SYNC_QUEUE) private readonly queue: Queue<StatementSyncApplyJobData>,
  ) {}

  @Get('kit')
  @ApiOperation({ summary: 'AI prompt (personalised with the user’s accounts) and JSON template' })
  getKit(@CurrentUser('id') userId: string) {
    return this.statementSyncService.getKit(userId);
  }

  @Get('template.xlsx')
  @ApiOperation({ summary: 'Download the Excel template' })
  downloadTemplate(@Res() res: Response) {
    res
      .set({
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="statement-template.xlsx"',
      })
      .send(buildTemplateWorkbook());
  }

  @Post('preview')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_FILE_BYTES } }))
  @ApiOperation({ summary: 'Parse a statement file and match it against existing transactions' })
  preview(
    @CurrentUser('id') userId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('accountOverrides') accountOverrides?: string,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');
    return this.statementSyncService.preview(userId, file, parseOverrides(accountOverrides));
  }

  @Get('uploads')
  @ApiOperation({ summary: 'Files read by "Upload files", newest first, with their extraction' })
  listUploads(@CurrentUser('id') userId: string) {
    return this.statementUploadsService.list(userId);
  }

  @Post('uploads')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 60000, limit: 30 } })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_UPLOAD_BYTES } }))
  @ApiOperation({
    summary: 'Read a statement/invoice (PDF, image, JSON/Excel/CSV) into the statement format',
  })
  extractUpload(
    @CurrentUser('id') userId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('passwords') passwords?: string,
    @Body('reread') reread?: string,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');
    return this.statementUploadsService.extract(
      userId,
      file,
      parsePasswords(passwords),
      reread === 'true',
    );
  }

  @Delete('uploads/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a file from the upload history' })
  removeUpload(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.statementUploadsService.remove(userId, id);
  }

  @Post('apply')
  @BlockDemo()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Queue the creates, updates and deletes chosen in the review (a background job)',
  })
  async apply(@CurrentUser('id') userId: string, @Body() dto: ApplyStatementSyncDto) {
    // The monitor row's id doubles as the Bull job id, so it shows in Job Monitoring.
    const monitor = await this.jobMonitorService.createJob(JobKind.TRANSACTION_IMPORT, userId, {
      source: 'statement_sync',
      label: dto.label,
    });
    const job = await this.queue.add('apply', { userId, dto }, { jobId: monitor.id });
    return { jobId: String(job.id) };
  }

  @Get('apply/:jobId')
  @ApiOperation({ summary: 'Progress, then result, of a queued statement sync' })
  async applyStatus(@CurrentUser('id') userId: string, @Param('jobId') jobId: string) {
    const job = await this.queue.getJob(jobId);
    // Someone else's job answers as missing, so its existence isn't disclosed.
    if (!job || job.data?.userId !== userId) throw new NotFoundException('Job not found');
    return {
      status: await job.getState(),
      progress: job.progress(),
      result: job.returnvalue ?? null,
      failedReason: job.failedReason ?? null,
    };
  }
}

/** Multipart fields arrive as strings: `{"0":"<accountId>"}` maps statement index → account. */
function parseOverrides(raw?: string): Record<string, string> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return Object.fromEntries(
        Object.entries(parsed).filter(([, v]) => typeof v === 'string'),
      ) as Record<string, string>;
    }
  } catch {
    // fall through
  }
  throw new BadRequestException('accountOverrides must be a JSON object');
}

/** Multipart `passwords`: a JSON array of strings (never stored or logged). */
function parsePasswords(raw?: string): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((p): p is string => typeof p === 'string' && !!p).slice(0, 20);
    }
  } catch {
    // fall through
  }
  throw new BadRequestException('passwords must be a JSON array of strings');
}
