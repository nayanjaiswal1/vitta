import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GroupsService } from './groups.service';
import { GroupCommentsService } from './group-comments.service';
import { RecurringGroupTransactionsService } from './recurring-group-transactions.service';
import { GroupBudgetsService } from './group-budgets.service';
import { GroupsController } from './groups.controller';
import {
  LedgerGroup,
  LedgerGroupMember,
  LedgerEntry,
  LedgerComment,
  RecurrenceRule,
  Budget,
} from '@database/entities';
// TODO: GroupComment → LedgerComment, RecurringGroupTransaction → RecurrenceRule, GroupBudget removed
const GroupComment = LedgerComment;
const RecurringGroupTransaction = RecurrenceRule;
const GroupBudget = null as any;
import { NotificationsModule } from '../notifications/notifications.module';
import { TransactionsModule } from '../transactions/transactions.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      LedgerGroup,
      LedgerGroupMember,
      LedgerEntry,
      GroupComment,
      RecurringGroupTransaction,
      Budget,
    ]),
    NotificationsModule,
    TransactionsModule,
  ],
  controllers: [GroupsController],
  providers: [
    GroupsService,
    GroupCommentsService,
    RecurringGroupTransactionsService,
    GroupBudgetsService,
  ],
  exports: [
    GroupsService,
    GroupCommentsService,
    RecurringGroupTransactionsService,
    GroupBudgetsService,
  ],
})
export class GroupsModule {}
