import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, LessThan } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  HouseholdInvitation,
  InvitationStatus,
} from '../entities/household-invitation.entity';
import {
  HouseholdMembership,
  HouseholdRole,
  MembershipStatus,
} from '../entities/household-membership.entity';
import { Household } from '../entities/household.entity';
import { User } from '@modules/auth/entities/user.entity';
import { CreateInvitationDto } from '../dto/create-invitation.dto';
import { RedisLockService } from '@common/services/redis-lock.service';
import { AuditService } from '@modules/audit/services/audit.service';
import { EmailService } from '@modules/email/services/email.service';
import { NotificationService } from '@modules/notifications/services/notification.service';
import * as crypto from 'crypto';
import { addDays } from 'date-fns';

@Injectable()
export class InvitationService {
  constructor(
    @InjectRepository(HouseholdInvitation)
    private invitationRepo: Repository<HouseholdInvitation>,
    @InjectRepository(HouseholdMembership)
    private membershipRepo: Repository<HouseholdMembership>,
    @InjectRepository(Household)
    private householdRepo: Repository<Household>,
    @InjectRepository(User)
    private userRepo: Repository<User>,
    private dataSource: DataSource,
    private eventEmitter: EventEmitter2,
    private redisLockService: RedisLockService,
    private auditService: AuditService,
    private emailService: EmailService,
    private notificationService: NotificationService,
  ) {}

  /**
   * Create invitation
   */
  async create(
    dto: CreateInvitationDto,
    invitedBy: string,
    householdId: string,
  ): Promise<HouseholdInvitation> {
    const lockKey = `household:${householdId}:invite:${dto.email}`;
    const lock = await this.redisLockService.acquire(lockKey, 5000);

    try {
      return await this.dataSource.transaction(async (manager) => {
        // Verify inviter is admin
        const inviterMembership = await manager.findOne(HouseholdMembership, {
          where: { householdId, userId: invitedBy, status: MembershipStatus.ACTIVE },
        });

        if (
          !inviterMembership ||
          ![HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(inviterMembership.role)
        ) {
          throw new ForbiddenException('Only admins can invite members');
        }

        // Check household member limit
        const household = await manager.findOne(Household, {
          where: { id: householdId },
        });

        if (!household) {
          throw new NotFoundException('Household not found');
        }

        const currentMemberCount = await manager.count(HouseholdMembership, {
          where: { householdId, status: MembershipStatus.ACTIVE },
        });

        if (currentMemberCount >= household.maxMembers) {
          throw new BadRequestException('Household member limit reached');
        }

        // Check if email is already a member
        const existingUser = await manager.findOne(User, {
          where: { email: dto.email },
        });

        if (existingUser) {
          const existingMembership = await manager.findOne(HouseholdMembership, {
            where: {
              householdId,
              userId: existingUser.id,
              status: MembershipStatus.ACTIVE,
            },
          });

          if (existingMembership) {
            throw new BadRequestException('User is already a member');
          }
        }

        // Check for existing pending invitation
        const existingInvitation = await manager.findOne(HouseholdInvitation, {
          where: {
            householdId,
            email: dto.email,
            status: InvitationStatus.PENDING,
          },
        });

        if (existingInvitation) {
          // Resend invitation email
          await this.sendInvitationEmail(existingInvitation, household, inviterMembership.user);
          return existingInvitation;
        }

        // Create new invitation
        const invitation = manager.create(HouseholdInvitation, {
          householdId,
          invitedBy,
          email: dto.email,
          role: dto.role,
          message: dto.message,
          token: this.generateSecureToken(),
          expiresAt: addDays(new Date(), 7),
          status: InvitationStatus.PENDING,
        });

        await manager.save(invitation);

        // Send invitation email
        await this.sendInvitationEmail(invitation, household, inviterMembership.user);

        // Emit event
        this.eventEmitter.emit('household.invitation_created', {
          householdId,
          invitationId: invitation.id,
          email: dto.email,
          invitedBy,
        });

        // Audit log
        await this.auditService.log({
          householdId,
          actorId: invitedBy,
          action: 'INVITATION_CREATED',
          resourceType: 'invitation',
          resourceId: invitation.id,
          metadata: { email: dto.email, role: dto.role },
        });

        return invitation;
      });
    } finally {
      await lock.release();
    }
  }

  /**
   * Accept invitation
   */
  async accept(token: string, userId: string): Promise<HouseholdMembership> {
    const lockKey = `invitation:accept:${token}`;
    const lock = await this.redisLockService.acquire(lockKey, 5000);

    try {
      return await this.dataSource.transaction(async (manager) => {
        // Find invitation
        const invitation = await manager.findOne(HouseholdInvitation, {
          where: { token, status: InvitationStatus.PENDING },
          relations: ['household'],
          lock: { mode: 'pessimistic_write' },
        });

        if (!invitation) {
          throw new NotFoundException('Invitation not found or expired');
        }

        // Check expiry
        if (invitation.expiresAt < new Date()) {
          invitation.status = InvitationStatus.EXPIRED;
          await manager.save(invitation);
          throw new BadRequestException('Invitation has expired');
        }

        // Verify email matches
        const user = await manager.findOne(User, { where: { id: userId } });
        if (!user || user.email.toLowerCase() !== invitation.email.toLowerCase()) {
          throw new BadRequestException('Email mismatch');
        }

        // Check if already a member
        const existingMembership = await manager.findOne(HouseholdMembership, {
          where: { householdId: invitation.householdId, userId },
        });

        if (existingMembership) {
          if (existingMembership.status === MembershipStatus.LEFT) {
            // Re-activate membership
            existingMembership.status = MembershipStatus.ACTIVE;
            existingMembership.role = invitation.role;
            existingMembership.joinedAt = new Date();
            existingMembership.leftAt = null;
            await manager.save(existingMembership);

            // Update invitation
            invitation.status = InvitationStatus.ACCEPTED;
            invitation.acceptedAt = new Date();
            invitation.recipientId = userId;
            await manager.save(invitation);

            return existingMembership;
          } else {
            throw new BadRequestException('Already a member of this household');
          }
        }

        // Create new membership
        const membership = manager.create(HouseholdMembership, {
          householdId: invitation.householdId,
          userId,
          role: invitation.role,
          invitedBy: invitation.invitedBy,
          status: MembershipStatus.ACTIVE,
          displayName: user.firstName
            ? `${user.firstName} ${user.lastName || ''}`
            : user.email.split('@')[0],
        });

        await manager.save(membership);

        // Update invitation
        invitation.status = InvitationStatus.ACCEPTED;
        invitation.acceptedAt = new Date();
        invitation.recipientId = userId;
        await manager.save(invitation);

        // Send welcome email
        await this.emailService.send({
          to: user.email,
          subject: `Welcome to ${invitation.household.name}`,
          template: 'household-welcome',
          context: {
            userName: user.firstName || 'there',
            householdName: invitation.household.name,
            role: invitation.role,
          },
        });

        // Notify inviter
        await this.notificationService.send({
          userId: invitation.invitedBy,
          type: 'INVITATION_ACCEPTED',
          title: 'Invitation accepted',
          message: `${membership.displayName} has joined the household`,
          metadata: {
            householdId: invitation.householdId,
            memberId: userId,
          },
        });

        // Emit event
        this.eventEmitter.emit('household.invitation_accepted', {
          householdId: invitation.householdId,
          invitationId: invitation.id,
          userId,
        });

        // Audit log
        await this.auditService.log({
          householdId: invitation.householdId,
          actorId: userId,
          action: 'INVITATION_ACCEPTED',
          resourceType: 'invitation',
          resourceId: invitation.id,
        });

        return membership;
      });
    } finally {
      await lock.release();
    }
  }

  /**
   * Revoke invitation
   */
  async revoke(
    invitationId: string,
    revokedBy: string,
    householdId: string,
  ): Promise<void> {
    const lockKey = `invitation:revoke:${invitationId}`;
    const lock = await this.redisLockService.acquire(lockKey, 5000);

    try {
      await this.dataSource.transaction(async (manager) => {
        // Verify revoker is admin
        const revokerMembership = await manager.findOne(HouseholdMembership, {
          where: { householdId, userId: revokedBy, status: MembershipStatus.ACTIVE },
        });

        if (
          !revokerMembership ||
          ![HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(revokerMembership.role)
        ) {
          throw new ForbiddenException('Only admins can revoke invitations');
        }

        // Find invitation
        const invitation = await manager.findOne(HouseholdInvitation, {
          where: {
            id: invitationId,
            householdId,
            status: InvitationStatus.PENDING,
          },
          lock: { mode: 'pessimistic_write' },
        });

        if (!invitation) {
          throw new NotFoundException('Pending invitation not found');
        }

        // Update status
        invitation.status = InvitationStatus.REVOKED;
        invitation.revokedAt = new Date();
        invitation.revokedBy = revokedBy;
        await manager.save(invitation);

        // Emit event
        this.eventEmitter.emit('household.invitation_revoked', {
          householdId,
          invitationId,
          revokedBy,
        });

        // Audit log
        await this.auditService.log({
          householdId,
          actorId: revokedBy,
          action: 'INVITATION_REVOKED',
          resourceType: 'invitation',
          resourceId: invitationId,
          metadata: { email: invitation.email },
        });
      });
    } finally {
      await lock.release();
    }
  }

  /**
   * List pending invitations for household
   */
  async findAll(householdId: string, userId: string): Promise<HouseholdInvitation[]> {
    // Verify requester is admin
    const membership = await this.membershipRepo.findOne({
      where: { householdId, userId, status: MembershipStatus.ACTIVE },
    });

    if (
      !membership ||
      ![HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(membership.role)
    ) {
      throw new ForbiddenException('Only admins can view invitations');
    }

    return this.invitationRepo.find({
      where: { householdId, status: InvitationStatus.PENDING },
      relations: ['inviter'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Get invitation by token (public endpoint)
   */
  async findByToken(token: string): Promise<HouseholdInvitation> {
    const invitation = await this.invitationRepo.findOne({
      where: { token, status: InvitationStatus.PENDING },
      relations: ['household', 'inviter'],
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    // Check if expired
    if (invitation.expiresAt < new Date()) {
      throw new BadRequestException('Invitation has expired');
    }

    return invitation;
  }

  /**
   * Cron job to expire old invitations
   */
  @Cron(CronExpression.EVERY_HOUR)
  async expireOldInvitations(): Promise<void> {
    await this.invitationRepo.update(
      {
        status: InvitationStatus.PENDING,
        expiresAt: LessThan(new Date()),
      },
      {
        status: InvitationStatus.EXPIRED,
      },
    );
  }

  /**
   * Generate secure token
   */
  private generateSecureToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Send invitation email
   */
  private async sendInvitationEmail(
    invitation: HouseholdInvitation,
    household: Household,
    inviter: User,
  ): Promise<void> {
    // Check if recipient exists
    const existingUser = await this.userRepo.findOne({
      where: { email: invitation.email },
    });

    const inviteUrl = existingUser
      ? `${process.env.FRONTEND_URL}/households/accept/${invitation.token}`
      : `${process.env.FRONTEND_URL}/signup?inviteToken=${invitation.token}`;

    await this.emailService.send({
      to: invitation.email,
      subject: `${inviter.firstName || 'Someone'} invited you to join ${household.name}`,
      template: 'household-invitation',
      context: {
        inviterName: inviter.firstName
          ? `${inviter.firstName} ${inviter.lastName || ''}`
          : inviter.email,
        householdName: household.name,
        role: invitation.role,
        message: invitation.message,
        inviteUrl,
        expiresAt: invitation.expiresAt,
        isNewUser: !existingUser,
      },
    });
  }
}
