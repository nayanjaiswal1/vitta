import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserSearchController } from './user-search.controller';
import { UserSearchService } from './user-search.service';
import { UserConnectionService } from './user-connection.service';
import { User, UserConnection, LendBorrow, Notification } from '@database/entities';
import { InvitationsModule } from '../invitations/invitations.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, UserConnection, LendBorrow, Notification]),
    forwardRef(() => InvitationsModule),
  ],
  controllers: [UserSearchController],
  providers: [UserSearchService, UserConnectionService],
  exports: [UserSearchService, UserConnectionService],
})
export class UserSearchModule {}
