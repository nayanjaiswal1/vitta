import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  UseGuards,
  BadRequestException,
  UseInterceptors,
  UploadedFiles,
  Res,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { TransactionsService } from '../transactions.service';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { Ownership } from '@common/decorators/ownership.decorator';
import { Transaction } from '@database/entities';

@ApiTags('File Upload')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('transactions')
export class FileUploadController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post(':id/attachments')
  @Ownership(Transaction)
  @UseInterceptors(FilesInterceptor('files', 5))
  @ApiOperation({ summary: 'Upload attachments for a transaction' })
  uploadFile(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    if (!files?.length) {
      throw new BadRequestException('No attachment files were uploaded');
    }

    return this.transactionsService.addAttachments(id, userId, files);
  }

  @Post(':id/attachments/multiple')
  @Ownership(Transaction)
  @UseInterceptors(FilesInterceptor('files', 10))
  @ApiOperation({ summary: 'Upload multiple attachments for a transaction' })
  uploadMultiple(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    if (!files?.length) {
      throw new BadRequestException('No attachment files were uploaded');
    }

    return this.transactionsService.addAttachments(id, userId, files);
  }

  @Get(':id/attachments')
  @Ownership(Transaction)
  @ApiOperation({ summary: 'Get all attachments for a transaction' })
  getFiles(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.transactionsService.getAttachments(id, userId);
  }

  @Get(':id/attachments/:fileId')
  @Ownership(Transaction)
  @ApiOperation({ summary: 'Get a specific attachment for a transaction' })
  getFile(
    @Param('id') id: string,
    @Param('fileId') fileId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.transactionsService.getAttachment(id, fileId, userId);
  }

  @Delete(':id/attachments/:fileId')
  @Ownership(Transaction)
  @ApiOperation({ summary: 'Delete a specific attachment from a transaction' })
  deleteFile(
    @Param('id') id: string,
    @Param('fileId') fileId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.transactionsService.deleteAttachment(id, fileId, userId);
  }

  @Get(':id/attachments/:fileId/download')
  @Ownership(Transaction)
  @ApiOperation({ summary: 'Download a specific attachment from a transaction' })
  async downloadFile(
    @Param('id') id: string,
    @Param('fileId') fileId: string,
    @CurrentUser('id') userId: string,
    @Res() res: Response,
  ) {
    const attachment = await this.transactionsService.getAttachmentUrl(id, fileId, userId);

    if (!attachment) {
      throw new BadRequestException('Attachment not found');
    }

    if (attachment.url) {
      return res.redirect(attachment.url);
    }

    return res.json({
      success: true,
      fileName: attachment.fileName,
      mimeType: attachment.mimeType,
      // In production, this would stream the file
      message: 'File download not implemented - URL redirect only',
    });
  }
}
