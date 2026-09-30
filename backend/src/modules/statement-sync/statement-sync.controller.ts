import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { BlockDemo } from '@common/decorators/block-demo.decorator';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { StatementSyncService } from './statement-sync.service';
import { ApplyStatementSyncDto } from './dto/apply-statement-sync.dto';
import { buildTemplateWorkbook } from './statement-format';

const MAX_FILE_BYTES = 5 * 1024 * 1024;

@ApiTags('Statement Sync')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('statement-sync')
export class StatementSyncController {
  constructor(private readonly statementSyncService: StatementSyncService) {}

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

  @Post('apply')
  @BlockDemo()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Create, update and delete transactions chosen in the review' })
  apply(@CurrentUser('id') userId: string, @Body() dto: ApplyStatementSyncDto) {
    return this.statementSyncService.apply(userId, dto);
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
