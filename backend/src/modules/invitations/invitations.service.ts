import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Invitation, InvitationStatus, InvitationType, User } from '@database/entities';
import { InviteUserDto } from '../user-search/dto/user-search.dto';

@Injectable()
export class InvitationsService {
  private readonly logger = new Logger(InvitationsService.name);

  constructor(
    @InjectRepository(Invitation)
    private invitationRepository: Repository<Invitation>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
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
      throw new Error('Invitation not found');
    }

    if (invitation.status !== InvitationStatus.PENDING) {
      throw new Error('Invitation is no longer pending');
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
      throw new Error('Invitation not found');
    }

    if (invitation.status !== InvitationStatus.PENDING) {
      throw new Error('Can only resend pending invitations');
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
      throw new Error('Invitation not found');
    }

    invitation.status = InvitationStatus.CANCELLED;
    await this.invitationRepository.save(invitation);
  }

  private async sendInvitationEmail(invitation: Invitation): Promise<void> {
    // TODO: Implement email sending via MailService
    // For now, log the invitation details for development
    this.logger.debug(`Sending invitation email to ${invitation.email}`);
    this.logger.debug(`Invitation type: ${invitation.type}`);
    this.logger.debug(`Invitation link: https://app.example.com/invite/${invitation.id}`);

    // In production, use a proper email service like SendGrid, AWS SES, etc.
    // Example:
    // await this.emailService.sendInvitation({
    //   to: invitation.email,
    //   inviterName: invitation.inviter.firstName,
    //   type: invitation.type,
    //   invitationLink: `https://app.example.com/invite/${invitation.id}`,
    //   message: invitation.message,
    // });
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
