import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  UseGuards,
  Patch,
  Query,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { EmailService } from './email.service';
import { ConnectEmailDto, SyncEmailDto, EmailPreferencesDto } from './dto/email.dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { BlockDemo } from '@common/decorators/block-demo.decorator';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { EmailParsingStatus } from '@database/entities';
import { EmailSyncJobData } from './processors/email-sync.processor';

@ApiTags('Email')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('email')
export class EmailController {
  constructor(
    private readonly emailService: EmailService,
    @InjectQueue('email') private readonly emailQueue: Queue<EmailSyncJobData>,
  ) {}

  @Get('gmail/auth-url')
  @BlockDemo()
  @ApiOperation({ summary: 'Get Gmail OAuth authorization URL' })
  @ApiResponse({ status: 200, description: 'Returns OAuth URL' })
  getGmailAuthUrl() {
    return this.emailService.getGmailAuthUrl();
  }

  @Post('gmail/callback')
  @BlockDemo()
  @ApiOperation({ summary: 'Handle Gmail OAuth callback' })
  @ApiResponse({ status: 201, description: 'Gmail connection created' })
  handleGmailCallback(@CurrentUser('id') userId: string, @Body('code') code: string) {
    return this.emailService.handleOAuthCallback(userId, code);
  }

  @Post('connect')
  @BlockDemo()
  @ApiOperation({ summary: 'Connect email account' })
  @ApiResponse({ status: 201, description: 'Email connection created' })
  connectEmail(@CurrentUser('id') userId: string, @Body() connectDto: ConnectEmailDto) {
    return this.emailService.connectEmail(userId, connectDto);
  }

  @Get('connections')
  @ApiOperation({ summary: 'Get all email connections' })
  @ApiResponse({ status: 200, description: 'Returns list of email connections' })
  getConnections(@CurrentUser('id') userId: string) {
    return this.emailService.getConnections(userId);
  }

  @Delete('connections/:connectionId')
  @BlockDemo()
  @ApiOperation({ summary: 'Disconnect email account' })
  @ApiResponse({ status: 200, description: 'Email connection disconnected' })
  disconnectEmail(@CurrentUser('id') userId: string, @Param('connectionId') connectionId: string) {
    return this.emailService.disconnectEmail(userId, connectionId);
  }

  @Post('sync')
  @BlockDemo()
  @ApiOperation({ summary: 'Sync emails and extract transactions' })
  @ApiResponse({ status: 200, description: 'Email sync completed' })
  async syncEmails(@CurrentUser('id') userId: string, @Body() syncDto: SyncEmailDto) {
    // Routed through the 'email' Bull queue (already configured with a rate limiter, retry
    // backoff and stalled-job recovery) rather than calling EmailService directly, so only one
    // worker ever executes a given sync even when the API runs behind multiple instances
    // sharing the same Redis-backed queue. Overlapping syncs of the same connection are still
    // prevented by EmailService's own status check (SYNCING blocks a second run) — deliberately
    // not also using a fixed Bull jobId for that, since a completed job's id lingers for an
    // hour (removeOnComplete.age) and add() with a reused id returns the stale cached result
    // instead of running again.
    // The controller still awaits completion so the response shape (and the frontend toast
    // that reads transactionsSaved/emailsProcessed from it) is unchanged.
    const job = await this.emailQueue.add(
      syncDto.connectionId ? 'sync-single-connection' : 'sync-emails',
      { userId, connectionId: syncDto.connectionId, notifyUser: false },
    );

    try {
      return await job.finished();
    } catch (error) {
      // Bull rejects with a plain Error reconstructed from the job's failure reason, losing
      // the original exception's status code — surface it as a 400 rather than a bare 500 so
      // the frontend keeps getting a readable message.
      throw new BadRequestException(error.message);
    }
  }

  @Patch('connections/:connectionId/preferences')
  @BlockDemo()
  @ApiOperation({ summary: 'Update email sync preferences' })
  @ApiResponse({ status: 200, description: 'Preferences updated' })
  updatePreferences(
    @CurrentUser('id') userId: string,
    @Param('connectionId') connectionId: string,
    @Body() preferencesDto: EmailPreferencesDto,
  ) {
    return this.emailService.updatePreferences(userId, connectionId, preferencesDto);
  }

  @Get('connections/:connectionId/status')
  @ApiOperation({ summary: 'Get sync status' })
  @ApiResponse({ status: 200, description: 'Returns sync status' })
  getSyncStatus(@CurrentUser('id') userId: string, @Param('connectionId') connectionId: string) {
    return this.emailService.getSyncStatus(userId, connectionId);
  }

  // Email Message Management Endpoints

  @Get('messages')
  @ApiOperation({ summary: 'List emails with parsed data' })
  @ApiResponse({ status: 200, description: 'Returns list of emails with parsed transaction data' })
  listEmails(
    @CurrentUser('id') userId: string,
    @Query('connectionId') connectionId?: string,
    @Query('parsingStatus') parsingStatus?: EmailParsingStatus,
    @Query('hasTransactions') hasTransactions?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.emailService.listEmails(userId, {
      connectionId,
      parsingStatus,
      hasTransactions: hasTransactions === 'true',
      limit: limit ? parseInt(limit) : undefined,
      offset: offset ? parseInt(offset) : undefined,
    });
  }

  @Get('messages/:emailId')
  @ApiOperation({ summary: 'Get email details with parsed data' })
  @ApiResponse({ status: 200, description: 'Returns email with full details' })
  getEmail(@CurrentUser('id') userId: string, @Param('emailId') emailId: string) {
    return this.emailService.getEmail(userId, emailId);
  }

  @Post('messages/:emailId/reparse')
  @BlockDemo()
  @ApiOperation({ summary: 'Retrigger parsing for a specific email' })
  @ApiResponse({ status: 200, description: 'Email reparsed successfully' })
  reparseEmail(@CurrentUser('id') userId: string, @Param('emailId') emailId: string) {
    return this.emailService.reparseEmail(userId, emailId);
  }

  @Patch('messages/:emailId/parsed-data')
  @BlockDemo()
  @ApiOperation({ summary: 'Manually update parsed transaction data' })
  @ApiResponse({ status: 200, description: 'Parsed data updated successfully' })
  updateParsedData(
    @CurrentUser('id') userId: string,
    @Param('emailId') emailId: string,
    @Body() updatedData: { transactions?: any[]; orders?: any[] },
  ) {
    return this.emailService.updateParsedData(userId, emailId, updatedData);
  }

  @Delete('messages/:emailId')
  @BlockDemo()
  @ApiOperation({ summary: 'Delete email message' })
  @ApiResponse({ status: 200, description: 'Email deleted successfully' })
  deleteEmail(@CurrentUser('id') userId: string, @Param('emailId') emailId: string) {
    return this.emailService.deleteEmail(userId, emailId);
  }
}
