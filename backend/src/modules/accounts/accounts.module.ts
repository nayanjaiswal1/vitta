import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccountsService } from './accounts.service';
import { AccountsController } from './accounts.controller';
import { AccountMatchingService } from './account-matching.service';
import { Account, Transaction } from '@database/entities';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Account, Transaction]),
    AuditModule,
  ],
  controllers: [AccountsController],
  providers: [AccountsService, AccountMatchingService],
  exports: [AccountsService, AccountMatchingService],
})
export class AccountsModule {}
