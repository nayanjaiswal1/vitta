import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { BullModule } from '@nestjs/bull';
import { EmailService } from './email.service';
import { EmailController } from './email.controller';
import { GmailOAuthService } from './gmail-oauth.service';
import { EmailParserService } from './email-parser.service';
import { EmailCategorizationService } from './email-categorization.service';
import { EmailSyncProcessor } from './processors/email-sync.processor';
import { EmailConnection, Transaction, Account, EmailMessage, Category } from '@database/entities';
import { AiModule } from '@modules/ai/ai.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([EmailConnection, Transaction, Account, EmailMessage, Category]),
    BullModule.registerQueue({
      name: 'email',
    }),
    ConfigModule,
    AiModule,
  ],
  controllers: [EmailController],
  providers: [
    EmailService,
    GmailOAuthService,
    EmailParserService,
    EmailCategorizationService,
    EmailSyncProcessor,
  ],
  exports: [EmailService],
})
export class EmailModule {}
