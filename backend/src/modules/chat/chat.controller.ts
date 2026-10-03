import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  UseGuards,
  Query,
  Patch,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ChatService } from './chat.service';
import {
  SendMessageDto,
  ProcessCommandDto,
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
}
