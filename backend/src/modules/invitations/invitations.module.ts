import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InvitationsService } from './invitations.service';
import { Invitation, User } from '@database/entities';
import { MailModule } from '../mail/mail.module';

@Module({
  imports: [TypeOrmModule.forFeature([Invitation, User]), MailModule],
  providers: [InvitationsService],
  exports: [InvitationsService],
})
export class InvitationsModule { }
