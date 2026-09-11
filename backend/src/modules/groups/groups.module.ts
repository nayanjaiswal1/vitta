import { Module, forwardRef } from '@nestjs/common';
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
  LedgerEntrySplit,
  LedgerSplitLineItem,
  LedgerComment,
  RecurrenceRule,
  Budget,
  Transaction,
  TransactionLineItem,
} from '@database/entities';
// TODO: GroupComment → LedgerComment, RecurringGroupTransaction → RecurrenceRule, GroupBudget removed
const GroupComment = LedgerComment;
const RecurringGroupTransaction = RecurrenceRule;
import { NotificationsModule } from '../notifications/notifications.module';
import { TransactionsModule } from '../transactions/transactions.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      LedgerGroup,
      LedgerGroupMember,
      LedgerEntry,
      LedgerEntrySplit,
      LedgerSplitLineItem,
      GroupComment,
      RecurringGroupTransaction,
      Budget,
      Transaction,
      TransactionLineItem,
    ]),
    NotificationsModule,
    forwardRef(() => TransactionsModule),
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
