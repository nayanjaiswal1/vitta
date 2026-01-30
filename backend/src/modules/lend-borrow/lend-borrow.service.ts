import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  LendBorrow,
  LendBorrowStatus,
  LendBorrowType,
  User,
  Notification,
  NotificationType,
  InvitationType,
} from '@database/entities';
import { CreateLendBorrowDto, UpdateLendBorrowDto, RecordPaymentDto } from './dto/lend-borrow.dto';
import { GroupsService } from '../groups/groups.service';
import { InvitationsService } from '../invitations/invitations.service';

@Injectable()
export class LendBorrowService {
  constructor(
    @InjectRepository(LendBorrow)
    private lendBorrowRepository: Repository<LendBorrow>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Notification)
    private notificationRepository: Repository<Notification>,
    @Inject(forwardRef(() => GroupsService))
    private groupsService: GroupsService,
    @Inject(forwardRef(() => InvitationsService))
    private invitationsService: InvitationsService,
  ) {}

  async create(userId: string, createDto: CreateLendBorrowDto) {
    let invitationId: string | undefined;

    // If linkedUserId is provided, fetch user details
    if (createDto.linkedUserId) {
      const linkedUser = await this.userRepository.findOne({
        where: { id: createDto.linkedUserId },
      });

      if (!linkedUser) {
        throw new NotFoundException('Linked user not found');
      }

      // Auto-fill person details from linked user if not provided
      if (!createDto.personName) {
        createDto.personName = `${linkedUser.firstName} ${linkedUser.lastName}`;
      }
      if (!createDto.personEmail) {
        createDto.personEmail = linkedUser.email;
      }
    }

    // Send invitation if user is placeholder and sendInvitation is true
    if (createDto.isPlaceholder && createDto.sendInvitation && createDto.personEmail) {
      const invitation = await this.invitationsService.create(userId, {
        email: createDto.personEmail,
        phone: createDto.personPhone,
        invitedName: createDto.personName,
        type: InvitationType.LEND_BORROW,
        metadata: {
          amount: createDto.amount,
          description: createDto.description,
          type: createDto.type,
        },
      });
      invitationId = invitation.id;
    }

    const lendBorrow = this.lendBorrowRepository.create({
      ...createDto,
      userId,
      invitationId,
      isPlaceholder: createDto.isPlaceholder || !createDto.linkedUserId,
    });

    const saved = await this.lendBorrowRepository.save(lendBorrow);

    // Send notification to linked user if registered
    if (createDto.linkedUserId) {
      await this.sendLendBorrowNotification(userId, createDto.linkedUserId, saved);
    }

    return saved;
  }

  async findAll(userId: string, status?: LendBorrowStatus) {
    const where: any = { userId };
    if (status) {
      where.status = status;
    }

    return this.lendBorrowRepository.find({
      where,
      order: { date: 'DESC' },
    });
  }

  async findByType(userId: string, type: LendBorrowType) {
    return this.lendBorrowRepository.find({
      where: { userId, type },
      order: { date: 'DESC' },
    });
  }

  async findOne(id: string, userId: string) {
    const lendBorrow = await this.lendBorrowRepository.findOne({
      where: { id, userId },
    });

    if (!lendBorrow) {
      throw new NotFoundException('Record not found');
    }

    return lendBorrow;
  }

  async update(id: string, userId: string, updateDto: UpdateLendBorrowDto) {
    const lendBorrow = await this.findOne(id, userId);
    Object.assign(lendBorrow, updateDto);
    return this.lendBorrowRepository.save(lendBorrow);
  }

  async remove(id: string, userId: string) {
    const lendBorrow = await this.findOne(id, userId);
    return this.lendBorrowRepository.remove(lendBorrow);
  }

  async recordPayment(id: string, userId: string, paymentDto: RecordPaymentDto) {
    const lendBorrow = await this.findOne(id, userId);

    if (lendBorrow.status === LendBorrowStatus.SETTLED) {
      throw new BadRequestException('This record is already settled');
    }

    const amountRemaining = Number(lendBorrow.amount) - Number(lendBorrow.amountPaid);
    if (paymentDto.amount > amountRemaining) {
      throw new BadRequestException('Payment amount exceeds remaining amount');
    }

    lendBorrow.amountPaid = Number(lendBorrow.amountPaid) + Number(paymentDto.amount);

    // Update status
    const newAmountRemaining = Number(lendBorrow.amount) - Number(lendBorrow.amountPaid);
    if (newAmountRemaining <= 0) {
      lendBorrow.status = LendBorrowStatus.SETTLED;
      lendBorrow.amountPaid = lendBorrow.amount;
    } else if (lendBorrow.amountPaid > 0) {
      lendBorrow.status = LendBorrowStatus.PARTIAL;
    }

    return this.lendBorrowRepository.save(lendBorrow);
  }

  async markAsSettled(id: string, userId: string) {
    const lendBorrow = await this.findOne(id, userId);

    lendBorrow.amountPaid = lendBorrow.amount;
    lendBorrow.status = LendBorrowStatus.SETTLED;

    return this.lendBorrowRepository.save(lendBorrow);
  }

  async getSummary(userId: string) {
    const records = await this.findAll(userId);

    const lentRecords = records.filter((r) => r.type === 'lend');
    const borrowedRecords = records.filter((r) => r.type === 'borrow');

    const totalLent = lentRecords.reduce((sum, r) => sum + Number(r.amount), 0);
    const totalLentOutstanding = lentRecords
      .filter((r) => r.status !== LendBorrowStatus.SETTLED)
      .reduce((sum, r) => sum + (Number(r.amount) - Number(r.amountPaid)), 0);

    const totalBorrowed = borrowedRecords.reduce((sum, r) => sum + Number(r.amount), 0);
    const totalBorrowedOutstanding = borrowedRecords
      .filter((r) => r.status !== LendBorrowStatus.SETTLED)
      .reduce((sum, r) => sum + (Number(r.amount) - Number(r.amountPaid)), 0);

    return {
      lending: {
        total: Number(totalLent.toFixed(2)),
        outstanding: Number(totalLentOutstanding.toFixed(2)),
        settled: Number((totalLent - totalLentOutstanding).toFixed(2)),
        count: lentRecords.length,
        pendingCount: lentRecords.filter((r) => r.status === LendBorrowStatus.PENDING).length,
      },
      borrowing: {
        total: Number(totalBorrowed.toFixed(2)),
        outstanding: Number(totalBorrowedOutstanding.toFixed(2)),
        settled: Number((totalBorrowed - totalBorrowedOutstanding).toFixed(2)),
        count: borrowedRecords.length,
        pendingCount: borrowedRecords.filter((r) => r.status === LendBorrowStatus.PENDING).length,
      },
      netPosition: Number((totalLentOutstanding - totalBorrowedOutstanding).toFixed(2)),
    };
  }

  async getUpcomingDue(userId: string) {
    const now = new Date();
    const upcoming = await this.lendBorrowRepository
      .createQueryBuilder('lendBorrow')
      .where('lendBorrow.userId = :userId', { userId })
      .andWhere('lendBorrow.status != :status', { status: LendBorrowStatus.SETTLED })
      .andWhere('lendBorrow.dueDate IS NOT NULL')
      .andWhere('lendBorrow.dueDate >= :now', { now })
      .orderBy('lendBorrow.dueDate', 'ASC')
      .limit(10)
      .getMany();

    return upcoming.map((record) => ({
      id: record.id,
      type: record.type,
      personName: record.personName,
      amount: Number(record.amount) - Number(record.amountPaid),
      dueDate: record.dueDate,
      description: record.description,
      daysUntilDue: Math.ceil(
        (new Date(record.dueDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
      ),
    }));
  }

  async getOverdue(userId: string) {
    const now = new Date();
    const overdue = await this.lendBorrowRepository
      .createQueryBuilder('lendBorrow')
      .where('lendBorrow.userId = :userId', { userId })
      .andWhere('lendBorrow.status != :status', { status: LendBorrowStatus.SETTLED })
      .andWhere('lendBorrow.dueDate IS NOT NULL')
      .andWhere('lendBorrow.dueDate < :now', { now })
      .orderBy('lendBorrow.dueDate', 'ASC')
      .getMany();

    return overdue.map((record) => ({
      id: record.id,
      type: record.type,
      personName: record.personName,
      amount: Number(record.amount) - Number(record.amountPaid),
      dueDate: record.dueDate,
      description: record.description,
      daysOverdue: Math.ceil(
        (now.getTime() - new Date(record.dueDate).getTime()) / (1000 * 60 * 60 * 24),
      ),
    }));
  }

  async convertToGroup(id: string, userId: string) {
    const lendBorrow = await this.findOne(id, userId);

    if (lendBorrow.convertedToGroup) {
      throw new BadRequestException('This record has already been converted to a group');
    }

    if (lendBorrow.status === LendBorrowStatus.SETTLED) {
      throw new BadRequestException('Cannot convert a settled record to a group');
    }

    // Create a 2-person group
    const groupName =
      lendBorrow.type === 'lend'
        ? `Lent to ${lendBorrow.personName}`
        : `Borrowed from ${lendBorrow.personName}`;

    const group = await this.groupsService.createWithExternalContact(userId, {
      name: groupName,
      description: lendBorrow.description || `Converted from ${lendBorrow.type} record`,
      currency: lendBorrow.currency,
      externalContact: {
        name: lendBorrow.personName,
        email: lendBorrow.personEmail,
        phone: lendBorrow.personPhone,
      },
      initialTransaction: {
        description:
          lendBorrow.description || `${lendBorrow.type === 'lend' ? 'Lent' : 'Borrowed'} amount`,
        amount: Number(lendBorrow.amount),
        date: lendBorrow.date,
        paidBy: lendBorrow.type === 'lend' ? userId : 'external',
        notes: lendBorrow.notes,
        attachments: lendBorrow.attachments,
      },
    });

    // Mark lend/borrow as converted
    lendBorrow.convertedToGroup = true;
    lendBorrow.groupId = group.id;
    await this.lendBorrowRepository.save(lendBorrow);

    return {
      success: true,
      groupId: group.id,
      message: 'Successfully converted to shared expense group',
    };
  }

  private async sendLendBorrowNotification(
    fromUserId: string,
    toUserId: string,
    lendBorrow: LendBorrow,
  ): Promise<void> {
    const fromUser = await this.userRepository.findOne({ where: { id: fromUserId } });
    if (!fromUser) return;

    const notificationMessage =
      lendBorrow.type === 'lend'
        ? `${fromUser.firstName} ${fromUser.lastName} recorded that they lent you $${lendBorrow.amount}`
        : `${fromUser.firstName} ${fromUser.lastName} recorded that they borrowed $${lendBorrow.amount} from you`;

    const notification = this.notificationRepository.create({
      userId: toUserId,
      type: NotificationType.DUE_REPAYMENT,
      title: 'New Lend/Borrow Record',
      message: notificationMessage,
      data: {
        lendBorrowId: lendBorrow.id,
        fromUserId,
        fromUserName: `${fromUser.firstName} ${fromUser.lastName}`,
        amount: lendBorrow.amount,
        type: lendBorrow.type,
        description: lendBorrow.description,
      },
      link: `/shared-finance/lend-borrow/${lendBorrow.id}`,
    });

    await this.notificationRepository.save(notification);
  }

  async linkInvitationToRecord(invitationId: string, linkedUserId: string): Promise<void> {
    const records = await this.lendBorrowRepository.find({
      where: { invitationId },
    });

    for (const record of records) {
      record.linkedUserId = linkedUserId;
      record.isPlaceholder = false;
      await this.lendBorrowRepository.save(record);
    }
  }
}
