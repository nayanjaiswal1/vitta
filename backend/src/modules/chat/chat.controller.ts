import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Query,
  Patch,
  Res,
  Req,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse, ApiConsumes } from '@nestjs/swagger';
import { Response, Request } from 'express';
import { ChatService } from './chat.service';
import {
  SendMessageDto,
  ProcessCommandDto,
  ProcessDocumentDto,
  ConfirmProcessedDocumentDto,
  CreateConversationDto,
  UpdateConversationDto,
  GetConversationsDto,
  GetMessagesDto,
} from './dto/chat.dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';

@ApiTags('Chat')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  // ==================== Conversation Management ====================

  @Post('conversations')
  @ApiOperation({ summary: 'Create a new conversation' })
  @ApiResponse({ status: 201, description: 'Conversation created' })
  createConversation(@CurrentUser('id') userId: string, @Body() dto: CreateConversationDto) {
    return this.chatService.createConversation(userId, dto);
  }

  @Get('conversations')
  @ApiOperation({ summary: 'Get all conversations' })
  @ApiResponse({ status: 200, description: 'Returns list of conversations' })
  getConversations(@CurrentUser('id') userId: string, @Query() dto: GetConversationsDto) {
    return this.chatService.getConversations(userId, dto);
  }

  @Get('conversations/:conversationId')
  @ApiOperation({ summary: 'Get conversation details' })
  @ApiResponse({ status: 200, description: 'Returns conversation details' })
  getConversation(
    @CurrentUser('id') userId: string,
    @Param('conversationId') conversationId: string,
  ) {
    return this.chatService.getConversation(userId, conversationId);
  }

  @Patch('conversations/:conversationId')
  @ApiOperation({ summary: 'Update conversation' })
  @ApiResponse({ status: 200, description: 'Conversation updated' })
  updateConversation(
    @CurrentUser('id') userId: string,
    @Param('conversationId') conversationId: string,
    @Body() dto: UpdateConversationDto,
  ) {
    return this.chatService.updateConversation(userId, conversationId, dto);
  }

  @Delete('conversations/:conversationId')
  @ApiOperation({ summary: 'Delete conversation' })
  @ApiResponse({ status: 200, description: 'Conversation deleted' })
  deleteConversation(
    @CurrentUser('id') userId: string,
    @Param('conversationId') conversationId: string,
  ) {
    return this.chatService.deleteConversation(userId, conversationId);
  }

  @Get('conversations/:conversationId/messages')
  @ApiOperation({ summary: 'Get conversation messages' })
  @ApiResponse({ status: 200, description: 'Returns conversation messages' })
  getConversationMessages(
    @CurrentUser('id') userId: string,
    @Param('conversationId') conversationId: string,
    @Query() dto: GetMessagesDto,
  ) {
    return this.chatService.getMessages(userId, conversationId, dto);
  }

  // ==================== Legacy Endpoints (kept for compatibility) ====================

  @Post('message')
  @ApiOperation({ summary: 'Send chat message' })
  @ApiResponse({ status: 200, description: 'Returns AI response and actions' })
  sendMessage(@CurrentUser('id') userId: string, @Body() sendDto: SendMessageDto) {
    return this.chatService.sendMessage(userId, sendDto);
  }

  @Post('stream')
  @ApiOperation({ summary: 'Send chat message with streaming response' })
  @ApiResponse({ status: 200, description: 'Returns streaming SSE response', type: String })
  async streamMessage(
    @CurrentUser('id') userId: string,
    @Body() sendDto: SendMessageDto,
    @Res() res: Response,
  ) {
    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    try {
      await this.chatService.streamMessage(userId, sendDto, res);
    } catch (error) {
      // Send error in SSE format
      res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
      res.end();
    }
  }

  @Get('conversations/:conversationId/history')
  @ApiOperation({ summary: 'Get conversation history (legacy)' })
  @ApiResponse({ status: 200, description: 'Returns conversation messages' })
  getConversationHistory(
    @CurrentUser('id') userId: string,
    @Param('conversationId') conversationId: string,
  ) {
    return this.chatService.getConversationHistory(userId, conversationId);
  }

  @Delete('conversations/:conversationId/clear')
  @ApiOperation({ summary: 'Clear conversation history (legacy)' })
  @ApiResponse({ status: 200, description: 'Conversation cleared' })
  clearConversation(
    @CurrentUser('id') userId: string,
    @Param('conversationId') conversationId: string,
  ) {
    return this.chatService.clearConversation(userId, conversationId);
  }

  @Post('command')
  @ApiOperation({ summary: 'Execute chat command directly' })
  @ApiResponse({ status: 200, description: 'Command executed' })
  processCommand(@CurrentUser('id') userId: string, @Body() commandDto: ProcessCommandDto) {
    return this.chatService.processCommand(userId, commandDto);
  }

  @Get('suggestions')
  @ApiOperation({ summary: 'Get quick action suggestions' })
  @ApiResponse({ status: 200, description: 'Returns suggested commands' })
  getSuggestions(@CurrentUser('id') userId: string) {
    return this.chatService.getSuggestions(userId);
  }

  @Post('upload-document')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload and process invoice/receipt document' })
  @ApiResponse({ status: 200, description: 'Document processed and data extracted' })
  @ApiResponse({ status: 400, description: 'Invalid file or processing error' })
  async uploadDocument(
    @CurrentUser('id') userId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: ProcessDocumentDto,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    // Validate file type
    const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];

    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Invalid file type. Only JPG, PNG, and PDF files are allowed.');
    }

    // Validate file size (10MB max)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      throw new BadRequestException('File size exceeds 10MB limit');
    }

    return this.chatService.processDocument(userId, file, dto);
  }

  @Post('confirm-document')
  @ApiOperation({
    summary: 'Confirm a processed invoice/receipt as transaction and expense records',
  })
  @ApiResponse({ status: 200, description: 'Document confirmed successfully' })
  confirmDocument(@CurrentUser('id') userId: string, @Body() dto: ConfirmProcessedDocumentDto) {
    return this.chatService.confirmDocumentTransaction(userId, dto);
  }
}
