import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LendBorrowService } from './lend-borrow.service';
import { LendBorrowController } from './lend-borrow.controller';
import { LedgerEntry, User, Notification } from '@database/entities';
import { GroupsModule } from '../groups/groups.module';
import { InvitationsModule } from '../invitations/invitations.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([LedgerEntry, User, Notification]),
    forwardRef(() => GroupsModule),
    forwardRef(() => InvitationsModule),
  ],
  controllers: [LendBorrowController],
  providers: [LendBorrowService],
  exports: [LendBorrowService],
})
export class LendBorrowModule {}
