import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  HouseholdMembership,
  HouseholdRole,
  MembershipStatus,
} from '../entities/household-membership.entity';
import { Household } from '../entities/household.entity';
import { User } from '@modules/auth/entities/user.entity';
import { UpdateMemberRoleDto } from '../dto/update-member-role.dto';
import { RedisLockService } from '@common/services/redis-lock.service';
import { AuditService } from '@modules/audit/services/audit.service';
import { NotificationService } from '@modules/notifications/services/notification.service';

import { NotificationType } from '@database/entities/notification.entity';
import { AuditAction } from '@database/entities/audit-log.entity';

@Injectable()
export class MembershipService {
  constructor(
    @InjectRepository(HouseholdMembership)
    private membershipRepo: Repository<HouseholdMembership>,
    @InjectRepository(Household)
    private householdRepo: Repository<Household>,
    @InjectRepository(User)
    private userRepo: Repository<User>,
    private dataSource: DataSource,
    @Inject(CACHE_MANAGER)
    private cacheManager: Cache,
    private eventEmitter: EventEmitter2,
    private redisLockService: RedisLockService,
    private auditService: AuditService,
    private notificationService: NotificationService,
  ) {}

  /**
   * Get all active members in household
   */
  async findAll(householdId: string, userId: string): Promise<HouseholdMembership[]> {
    // Verify requester is member
    const requesterMembership = await this.membershipRepo.findOne({
      where: { householdId, userId, status: MembershipStatus.ACTIVE },
    });

    if (!requesterMembership) {
      throw new ForbiddenException('Not a member of this household');
    }

    const cacheKey = `household:${householdId}:members`;
    const cached = await this.cacheManager.get<HouseholdMembership[]>(cacheKey);
    if (cached) return cached;

    const members = await this.membershipRepo.find({
      where: { householdId, status: MembershipStatus.ACTIVE },
      relations: ['user'],
      order: { role: 'ASC', joinedAt: 'ASC' },
    });

    // Cache for 5 minutes
    await this.cacheManager.set(cacheKey, members, 300000);

    return members;
  }

  /**
   * Get single member details
   */
  async findOne(
    householdId: string,
    memberId: string,
    requesterId: string,
  ): Promise<HouseholdMembership> {
    await this.verifyMembership(householdId, requesterId);

    const member = await this.membershipRepo.findOne({
      where: { householdId, userId: memberId, status: MembershipStatus.ACTIVE },
      relations: ['user', 'inviter'],
    });

    if (!member) {
      throw new NotFoundException('Member not found');
    }

    return member;
  }

  /**
   * Update member role with permission checks
   */
  async updateRole(
    householdId: string,
    memberId: string,
    requesterId: string,
    dto: UpdateMemberRoleDto,
  ): Promise<HouseholdMembership> {
    const lockKey = `household:${householdId}:member:${memberId}:update`;
    const lock = await this.redisLockService.acquire(lockKey, 5000);

    try {
      return await this.dataSource.transaction(async (manager) => {
        // Verify requester is admin
        const requesterMembership = await manager.findOne(HouseholdMembership, {
          where: { householdId, userId: requesterId, status: MembershipStatus.ACTIVE },
        });

        if (
          !requesterMembership ||
          ![HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(requesterMembership.role)
        ) {
          throw new ForbiddenException('Only admins can update member roles');
        }

        // Get target member
        const member = await manager.findOne(HouseholdMembership, {
          where: { householdId, userId: memberId, status: MembershipStatus.ACTIVE },
          lock: { mode: 'pessimistic_write' },
        });

        if (!member) {
          throw new NotFoundException('Member not found');
        }

        // Cannot change owner role
        if (member.role === HouseholdRole.OWNER) {
          throw new BadRequestException(
            'Cannot change owner role. Use transfer ownership instead.',
          );
        }

        // Only owner can promote to co-admin
        if (
          dto.role === HouseholdRole.CO_ADMIN &&
          requesterMembership.role !== HouseholdRole.OWNER
        ) {
          throw new ForbiddenException('Only owner can promote to co-admin');
        }

        // Optimistic locking
        if (dto.version && member.version !== dto.version) {
          throw new BadRequestException('Member has been modified by another user');
        }

        // Update role
        member.role = dto.role;
        if (dto.customPermissions) {
          member.customPermissions = dto.customPermissions;
        }
        member.version += 1;

        await manager.save(member);

        // Invalidate cache
        await this.invalidateMembershipCache(householdId, memberId);

        // Emit event
        this.eventEmitter.emit('household.member_role_changed', {
          householdId,
          memberId,
          oldRole: member.role,
          newRole: dto.role,
          changedBy: requesterId,
        });

        // Notify member
        await this.notificationService.send({
          userId: memberId,
          type: NotificationType.ROLE_CHANGED,
          title: 'Your role has been updated',
          message: `Your role in the household has been changed to ${dto.role}`
        });

        // Audit log
        await this.auditService.log({
          householdId,
          userId: requesterId,
          action: AuditAction.MEMBER_ROLE_UPDATED,
          entityType: 'member',
          entityId: member.id
        });

        return member;
      });
    } finally {
      await lock.release();
    }
  }

  /**
   * Remove member from household
   */
  async remove(householdId: string, memberId: string, requesterId: string): Promise<void> {
    const lockKey = `household:${householdId}:member:${memberId}:remove`;
    const lock = await this.redisLockService.acquire(lockKey, 5000);

    try {
      await this.dataSource.transaction(async (manager) => {
        // Verify requester is admin
        const requesterMembership = await manager.findOne(HouseholdMembership, {
          where: { householdId, userId: requesterId, status: MembershipStatus.ACTIVE },
        });

        if (
          !requesterMembership ||
          ![HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(requesterMembership.role)
        ) {
          throw new ForbiddenException('Only admins can remove members');
        }

        // Get target member
        const member = await manager.findOne(HouseholdMembership, {
          where: { householdId, userId: memberId, status: MembershipStatus.ACTIVE },
          lock: { mode: 'pessimistic_write' },
        });

        if (!member) {
          throw new NotFoundException('Member not found');
        }

        // Cannot remove owner
        if (member.role === HouseholdRole.OWNER) {
          throw new BadRequestException('Cannot remove owner');
        }

        // Only owner can remove co-admins
        if (
          member.role === HouseholdRole.CO_ADMIN &&
          requesterMembership.role !== HouseholdRole.OWNER
        ) {
          throw new ForbiddenException('Only owner can remove co-admins');
        }

        // Update membership status
        member.status = MembershipStatus.LEFT;
        member.leftAt = new Date();
        await manager.save(member);

        // Remove from account visibility lists
        await manager.query(
          `
          UPDATE household_accounts
          SET visible_to = array_remove(visible_to, $1::uuid),
              hidden_from = array_remove(hidden_from, $1::uuid)
          WHERE household_id = $2
        `,
          [memberId, householdId],
        );

        // Cancel allowances
        await manager.query(
          `
          UPDATE allowances
          SET is_active = false, end_date = NOW()
          WHERE household_id = $1 AND member_id = $2 AND is_active = true
        `,
          [householdId, memberId],
        );

        // Invalidate cache
        await this.invalidateMembershipCache(householdId, memberId);

        // Emit event
        this.eventEmitter.emit('household.member_removed', {
          householdId,
          memberId,
          removedBy: requesterId,
        });

        // Notify member
        await this.notificationService.send({
          userId: memberId,
          type: NotificationType.REMOVED_FROM_HOUSEHOLD,
          title: 'Removed from household',
          message: 'You have been removed from the household'
        });

        // Audit log
        await this.auditService.log({
          householdId,
          userId: requesterId,
          action: AuditAction.MEMBER_REMOVED,
          entityType: 'member',
          entityId: member.id
        });
      });
    } finally {
      await lock.release();
    }
  }

  /**
   * Suspend member (temporary restriction)
   */
  async suspend(
    householdId: string,
    memberId: string,
    requesterId: string,
    reason: string,
  ): Promise<void> {
    const lockKey = `household:${householdId}:member:${memberId}:suspend`;
    const lock = await this.redisLockService.acquire(lockKey, 5000);

    try {
      await this.dataSource.transaction(async (manager) => {
        // Verify requester is admin
        await this.verifyAdmin(householdId, requesterId);

        // Get target member
        const member = await manager.findOne(HouseholdMembership, {
          where: { householdId, userId: memberId, status: MembershipStatus.ACTIVE },
          lock: { mode: 'pessimistic_write' },
        });

        if (!member) {
          throw new NotFoundException('Member not found');
        }

        // Cannot suspend owner or co-admins
        if ([HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(member.role)) {
          throw new BadRequestException('Cannot suspend admins');
        }

        // Update status
        member.status = MembershipStatus.SUSPENDED;
        member.suspendedAt = new Date();
        member.suspendedBy = requesterId;
        member.suspendedReason = reason;
        await manager.save(member);

        // Invalidate cache
        await this.invalidateMembershipCache(householdId, memberId);

        // Emit event
        this.eventEmitter.emit('household.member_suspended', {
          householdId,
          memberId,
          suspendedBy: requesterId,
          reason,
        });

        // Notify member
        await this.notificationService.send({
          userId: memberId,
          type: NotificationType.ACCOUNT_SUSPENDED,
          title: 'Account suspended',
          message: `Your access has been suspended. Reason: ${reason}`
        });

        // Audit log
        await this.auditService.log({
          householdId,
          userId: requesterId,
          action: AuditAction.MEMBER_SUSPENDED,
          entityType: 'member',
          entityId: member.id
        });
      });
    } finally {
      await lock.release();
    }
  }

  /**
   * Unsuspend member
   */
  async unsuspend(householdId: string, memberId: string, requesterId: string): Promise<void> {
    const lockKey = `household:${householdId}:member:${memberId}:unsuspend`;
    const lock = await this.redisLockService.acquire(lockKey, 5000);

    try {
      await this.dataSource.transaction(async (manager) => {
        // Verify requester is admin
        await this.verifyAdmin(householdId, requesterId);

        // Get target member
        const member = await manager.findOne(HouseholdMembership, {
          where: { householdId, userId: memberId, status: MembershipStatus.SUSPENDED },
          lock: { mode: 'pessimistic_write' },
        });

        if (!member) {
          throw new NotFoundException('Suspended member not found');
        }

        // Restore status
        member.status = MembershipStatus.ACTIVE;
        member.suspendedAt = null;
        member.suspendedBy = null;
        member.suspendedReason = null;
        await manager.save(member);

        // Invalidate cache
        await this.invalidateMembershipCache(householdId, memberId);

        // Emit event
        this.eventEmitter.emit('household.member_unsuspended', {
          householdId,
          memberId,
          unsuspendedBy: requesterId,
        });

        // Notify member
        await this.notificationService.send({
          userId: memberId,
          type: NotificationType.ACCOUNT_RESTORED,
          title: 'Access restored',
          message: 'Your household access has been restored'
        });

        // Audit log
        await this.auditService.log({
          householdId,
          userId: requesterId,
          action: AuditAction.MEMBER_UNSUSPENDED,
          entityType: 'member',
          entityId: member.id
        });
      });
    } finally {
      await lock.release();
    }
  }

  /**
   * Member leaves household voluntarily
   */
  async leave(householdId: string, userId: string): Promise<void> {
    const lockKey = `household:${householdId}:member:${userId}:leave`;
    const lock = await this.redisLockService.acquire(lockKey, 5000);

    try {
      await this.dataSource.transaction(async (manager) => {
        const member = await manager.findOne(HouseholdMembership, {
          where: { householdId, userId, status: MembershipStatus.ACTIVE },
          lock: { mode: 'pessimistic_write' },
        });

        if (!member) {
          throw new NotFoundException('Membership not found');
        }

        // Owner cannot leave (must transfer ownership first)
        if (member.role === HouseholdRole.OWNER) {
          throw new BadRequestException('Owner must transfer ownership before leaving');
        }

        // Update status
        member.status = MembershipStatus.LEFT;
        member.leftAt = new Date();
        await manager.save(member);

        // Remove from visibility lists
        await manager.query(
          `
          UPDATE household_accounts
          SET visible_to = array_remove(visible_to, $1::uuid),
              hidden_from = array_remove(hidden_from, $1::uuid)
          WHERE household_id = $2
        `,
          [userId, householdId],
        );

        // Cancel allowances
        await manager.query(
          `
          UPDATE allowances
          SET is_active = false, end_date = NOW()
          WHERE household_id = $1 AND member_id = $2 AND is_active = true
        `,
          [householdId, userId],
        );

        // Invalidate cache
        await this.invalidateMembershipCache(householdId, userId);

        // Emit event
        this.eventEmitter.emit('household.member_left', {
          householdId,
          memberId: userId,
        });

        // Audit log
        await this.auditService.log({
          householdId,
          userId,
          action: AuditAction.MEMBER_LEFT,
          entityType: 'member',
          entityId: member.id,
        });
      });
    } finally {
      await lock.release();
    }
  }

  /**
   * Get membership (public method for guards)
   */
  async getMembership(
    householdId: string,
    userId: string,
  ): Promise<HouseholdMembership | null> {
    return this.membershipRepo.findOne({
      where: { householdId, userId, status: MembershipStatus.ACTIVE },
    });
  }

  /**
   * Verify user is member
   */
  private async verifyMembership(
    householdId: string,
    userId: string,
  ): Promise<HouseholdMembership> {
    const membership = await this.membershipRepo.findOne({
      where: { householdId, userId, status: MembershipStatus.ACTIVE },
    });

    if (!membership) {
      throw new ForbiddenException('Not a member of this household');
    }

    return membership;
  }

  /**
   * Verify user is admin
   */
  private async verifyAdmin(householdId: string, userId: string): Promise<HouseholdMembership> {
    const membership = await this.verifyMembership(householdId, userId);

    if (![HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(membership.role)) {
      throw new ForbiddenException('Only admins can perform this action');
    }

    return membership;
  }

  /**
   * Invalidate membership cache
   */
  private async invalidateMembershipCache(householdId: string, userId: string): Promise<void> {
    const keys = [
      `household:${householdId}:members`,
      `membership:${householdId}:${userId}`,
      `user:${userId}:households`,
    ];

    await Promise.all(keys.map((key) => this.cacheManager.del(key)));
  }
}
