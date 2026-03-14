import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { Invitation, InvitationStatus, InvitationType, User } from '@database/entities';
import { InviteUserDto } from '../user-search/dto/user-search.dto';
import { MailService } from '../mail/mail.service';

@Injectable()
export class InvitationsService {
  private readonly logger = new Logger(InvitationsService.name);

  constructor(
    @InjectRepository(Invitation)
    private invitationRepository: Repository<Invitation>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private readonly configService: ConfigService,
    private readonly mailService: MailService,
  ) {}

  async create(invitedBy: string, inviteDto: InviteUserDto): Promise<Invitation> {
    // Check if user already exists
    const existingUser = await this.userRepository.findOne({
      where: { email: inviteDto.email },
    });

    if (existingUser) {
      // If user exists, still create invitation but mark it differently
      // They might not be connected yet
    }

    // Create invitation with 30-day expiry
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    const invitation = this.invitationRepository.create({
      invitedBy,
      email: inviteDto.email,
      phone: inviteDto.phone,
      invitedName: inviteDto.invitedName,
      status: InvitationStatus.PENDING,
      type: inviteDto.type as InvitationType,
      metadata: inviteDto.metadata,
      message: inviteDto.message,
      expiresAt,
    });

    const savedInvitation = await this.invitationRepository.save(invitation);

    // Send invitation email (implement later)
    await this.sendInvitationEmail(savedInvitation);

    return savedInvitation;
  }

  async findPendingByEmail(email: string): Promise<Invitation[]> {
    return this.invitationRepository.find({
      where: {
        email: email.toLowerCase(),
        status: InvitationStatus.PENDING,
      },
      relations: ['inviter'],
    });
  }

  async acceptInvitation(invitationId: string, userId: string): Promise<Invitation> {
    const invitation = await this.invitationRepository.findOne({
      where: { id: invitationId },
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    if (invitation.status !== InvitationStatus.PENDING) {
      throw new BadRequestException('Invitation is no longer pending');
    }

    invitation.status = InvitationStatus.ACCEPTED;
    invitation.acceptedUserId = userId;
    invitation.acceptedAt = new Date();

    return this.invitationRepository.save(invitation);
  }

  async linkInvitationsToUser(email: string, userId: string): Promise<Invitation[]> {
    const pendingInvitations = await this.findPendingByEmail(email);

    const updatedInvitations = [];
    for (const invitation of pendingInvitations) {
      invitation.status = InvitationStatus.ACCEPTED;
      invitation.acceptedUserId = userId;
      invitation.acceptedAt = new Date();
      const updated = await this.invitationRepository.save(invitation);
      updatedInvitations.push(updated);
    }

    return updatedInvitations;
  }

  async getUserInvitations(userId: string): Promise<Invitation[]> {
    return this.invitationRepository.find({
      where: { invitedBy: userId },
      order: { createdAt: 'DESC' },
    });
  }

  async resendInvitation(invitationId: string, userId: string): Promise<Invitation> {
    const invitation = await this.invitationRepository.findOne({
      where: { id: invitationId, invitedBy: userId },
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    if (invitation.status !== InvitationStatus.PENDING) {
      throw new BadRequestException('Can only resend pending invitations');
    }

    // Extend expiry by 30 days
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);
    invitation.expiresAt = expiresAt;

    await this.invitationRepository.save(invitation);

    // Resend email
    await this.sendInvitationEmail(invitation);

    return invitation;
  }

  async cancelInvitation(invitationId: string, userId: string): Promise<void> {
    const invitation = await this.invitationRepository.findOne({
      where: { id: invitationId, invitedBy: userId },
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    invitation.status = InvitationStatus.CANCELLED;
    await this.invitationRepository.save(invitation);
  }

  private async sendInvitationEmail(invitation: Invitation): Promise<void> {
    try {
      // Get inviter name
      const inviterName = invitation.inviter
        ? `${invitation.inviter.firstName} ${invitation.inviter.lastName}`.trim()
        : 'Someone';

      // Determine group name if this is a group invitation
      let groupName: string | undefined;
      if (
        invitation.type === InvitationType.GROUP &&
        invitation.metadata &&
        (invitation.metadata as any).groupName
      ) {
        groupName = (invitation.metadata as any).groupName;
      }

      // Send invitation email using MailService
      await this.mailService.sendInvitation(invitation.email, inviterName, {
        invitationType: invitation.type,
        invitationToken: invitation.id,
        groupName,
        expiresAt: invitation.expiresAt,
      });

      this.logger.log(`Invitation email sent to ${invitation.email}`);
    } catch (error) {
      this.logger.error(`Failed to send invitation email: ${error.message}`);
      // Don't throw - invitation is still created even if email fails
    }
  }

  async checkExpiredInvitations(): Promise<void> {
    const now = new Date();
    const expiredInvitations = await this.invitationRepository.find({
      where: {
        status: InvitationStatus.PENDING,
      },
    });

    for (const invitation of expiredInvitations) {
      if (invitation.expiresAt && invitation.expiresAt < now) {
        invitation.status = InvitationStatus.EXPIRED;
        await this.invitationRepository.save(invitation);
      }
    }
  }
}
