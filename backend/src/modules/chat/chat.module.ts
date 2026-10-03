import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChatService } from './chat.service';
import { ChatController } from './chat.controller';
import { Transaction, Category, ChatConversation, ChatMessage, Account } from '@database/entities';
import { NlpModule } from '../nlp/nlp.module';
import { TransactionsModule } from '../transactions/transactions.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Transaction, Category, ChatConversation, ChatMessage, Account]),
    NlpModule,
    TransactionsModule,
  ],
  controllers: [ChatController],
  providers: [ChatService],
  exports: [ChatService],
})
export class ChatModule {}
