import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { Invitation, User } from '@database/entities';
import { InviteUserDto } from '../user-search/dto/user-search.dto';
import { MailService } from '../mail/mail.service';
export declare class InvitationsService {
    private invitationRepository;
    private userRepository;
    private readonly configService;
    private readonly mailService;
    private readonly logger;
    constructor(invitationRepository: Repository<Invitation>, userRepository: Repository<User>, configService: ConfigService, mailService: MailService);
    create(invitedBy: string, inviteDto: InviteUserDto): Promise<Invitation>;
    findPendingByEmail(email: string): Promise<Invitation[]>;
    acceptInvitation(invitationId: string, userId: string): Promise<Invitation>;
    linkInvitationsToUser(email: string, userId: string): Promise<Invitation[]>;
    getUserInvitations(userId: string): Promise<Invitation[]>;
    resendInvitation(invitationId: string, userId: string): Promise<Invitation>;
    cancelInvitation(invitationId: string, userId: string): Promise<void>;
    private sendInvitationEmail;
    checkExpiredInvitations(): Promise<void>;
}
