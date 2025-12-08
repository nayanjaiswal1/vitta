import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InvitationsService } from './invitations.service';
import { Invitation, User } from '@database/entities';

@Module({
  imports: [TypeOrmModule.forFeature([Invitation, User])],
  providers: [InvitationsService],
  exports: [InvitationsService],
})
export class InvitationsModule {}
