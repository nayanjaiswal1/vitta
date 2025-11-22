import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChatService } from './chat.service';
import { ChatController } from './chat.controller';
import { Transaction, Category, ChatConversation, ChatMessage } from '@database/entities';
import { DocumentProcessingModule } from '../document-processing/document-processing.module';
import { NlpModule } from '../nlp/nlp.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Transaction, Category, ChatConversation, ChatMessage]),
    DocumentProcessingModule,
    NlpModule,
  ],
  controllers: [ChatController],
  providers: [ChatService],
  exports: [ChatService],
})
export class ChatModule { }
