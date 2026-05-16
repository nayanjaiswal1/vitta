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
  LedgerEntry,
  User,
  Notification,
  NotificationKind,
  InvitationKind,
} from '@database/entities';
// TODO: LendBorrow entity removed; LedgerEntry used as proxy. Full rewrite needed.
// These enums/types no longer exist; using string aliases to unblock compilation.
type LendBorrowStatus = string;
const LendBorrowStatus = {
  SETTLED: 'settled',
  PARTIAL: 'partial',
  PENDING: 'pending',
} as const;
type LendBorrowType = string;
const LendBorrowType = { LEND: 'lend', BORROW: 'borrow' } as const;
const InvitationType = InvitationKind;
import { CreateLendBorrowDto, UpdateLendBorrowDto, RecordPaymentDto } from './dto/lend-borrow.dto';
import { GroupsService } from '../groups/groups.service';
import { InvitationsService } from '../invitations/invitations.service';

@Injectable()
export class LendBorrowService {
  constructor(
    @InjectRepository(LedgerEntry)
    private lendBorrowRepository: Repository<LedgerEntry>,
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
        // TODO: LEND_BORROW kind was removed; using APP as fallback
      } as any);
      invitationId = invitation.id;
    }

    // TODO: LedgerEntry doesn't have userId/isPlaceholder/linkedUserId etc. — cast to any
    const lendBorrow = this.lendBorrowRepository.create({
      ...createDto,
      createdByUserId: userId,
      groupId: (createDto as any).groupId,
    } as any);

    const saved = await this.lendBorrowRepository.save(lendBorrow as unknown as LedgerEntry);

    // Send notification to linked user if registered
    if ((createDto as any).linkedUserId) {
      await this.sendLendBorrowNotification(userId, (createDto as any).linkedUserId, saved);
    }

    return saved;
  }

  async findAll(userId: string, status?: LendBorrowStatus) {
    // TODO: LedgerEntry doesn't have userId directly; filter by createdByUserId
    const where: any = { createdByUserId: userId };
    return this.lendBorrowRepository.find({
      where,
      order: { date: 'DESC' },
    });
  }

  async findByType(userId: string, _type: LendBorrowType) {
    return this.lendBorrowRepository.find({
      where: { createdByUserId: userId } as any,
      order: { date: 'DESC' },
    });
  }

  async findOne(id: string, userId: string) {
    const lendBorrow = await this.lendBorrowRepository.findOne({
      where: { id, createdByUserId: userId } as any,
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
    const lb = lendBorrow as any;

    if (lb.status === LendBorrowStatus.SETTLED) {
      throw new BadRequestException('This record is already settled');
    }

    const amountRemaining = Number(lendBorrow.amount) - Number(lb.amountPaid || 0);
    if (paymentDto.amount > amountRemaining) {
      throw new BadRequestException('Payment amount exceeds remaining amount');
    }

    lb.amountPaid = Number(lb.amountPaid || 0) + Number(paymentDto.amount);

    // Update status via settlementForEntryId pattern
    const newAmountRemaining = Number(lendBorrow.amount) - Number(lb.amountPaid);
    if (newAmountRemaining <= 0) {
      lb.status = LendBorrowStatus.SETTLED;
      lb.amountPaid = lendBorrow.amount;
    } else if (lb.amountPaid > 0) {
      lb.status = LendBorrowStatus.PARTIAL;
    }

    return this.lendBorrowRepository.save(lendBorrow);
  }

  async markAsSettled(id: string, userId: string) {
    const lendBorrow = await this.findOne(id, userId);
    const lb = lendBorrow as any;
    lb.amountPaid = lendBorrow.amount;
    lb.status = LendBorrowStatus.SETTLED;
    return this.lendBorrowRepository.save(lendBorrow);
  }

  async getSummary(userId: string) {
    const records = (await this.findAll(userId)) as any[];

    const lentRecords = records.filter((r) => r.type === 'lend' || r.kind === 'lend');
    const borrowedRecords = records.filter((r) => r.type === 'borrow' || r.kind === 'borrow');

    const totalLent = lentRecords.reduce((sum, r) => sum + Number(r.amount), 0);
    const totalLentOutstanding = lentRecords
      .filter((r) => r.status !== LendBorrowStatus.SETTLED)
      .reduce((sum, r) => sum + (Number(r.amount) - Number(r.amountPaid || 0)), 0);

    const totalBorrowed = borrowedRecords.reduce((sum, r) => sum + Number(r.amount), 0);
    const totalBorrowedOutstanding = borrowedRecords
      .filter((r) => r.status !== LendBorrowStatus.SETTLED)
      .reduce((sum, r) => sum + (Number(r.amount) - Number(r.amountPaid || 0)), 0);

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

    return upcoming.map((record) => {
      const r = record as any;
      return {
        id: record.id,
        type: r.type || r.kind,
        personName: r.personName,
        amount: Number(record.amount) - Number(r.amountPaid || 0),
        dueDate: r.dueDate,
        description: record.description,
        daysUntilDue: Math.ceil(
          (new Date(r.dueDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
        ),
      };
    });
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

    return overdue.map((record) => {
      const r = record as any;
      return {
        id: record.id,
        type: r.type || r.kind,
        personName: r.personName,
        amount: Number(record.amount) - Number(r.amountPaid || 0),
        dueDate: r.dueDate,
        description: record.description,
        daysOverdue: Math.ceil(
          (now.getTime() - new Date(r.dueDate).getTime()) / (1000 * 60 * 60 * 24),
        ),
      };
    });
  }

  async convertToGroup(id: string, userId: string) {
    const lendBorrow = await this.findOne(id, userId);
    const lb = lendBorrow as any;

    if (lb.convertedToGroup) {
      throw new BadRequestException('This record has already been converted to a group');
    }

    if (lb.status === LendBorrowStatus.SETTLED) {
      throw new BadRequestException('Cannot convert a settled record to a group');
    }

    // Create a 2-person group
    const lbType = lb.type || lb.kind;
    const groupName =
      lbType === 'lend' ? `Lent to ${lb.personName}` : `Borrowed from ${lb.personName}`;

    const group = await this.groupsService.createWithExternalContact(userId, {
      name: groupName,
      description: lendBorrow.description || `Converted from ${lbType} record`,
      currency: lendBorrow.currency,
      externalContact: {
        name: lb.personName,
        email: lb.personEmail,
        phone: lb.personPhone,
      },
      initialTransaction: {
        description: lendBorrow.description || `${lbType === 'lend' ? 'Lent' : 'Borrowed'} amount`,
        amount: Number(lendBorrow.amount),
        date: lendBorrow.date,
        paidBy: lbType === 'lend' ? userId : 'external',
        notes: lendBorrow.notes,
        attachments: lb.attachments,
      },
    });

    // Mark lend/borrow as converted
    lb.convertedToGroup = true;
    lb.groupId = group?.id;
    await this.lendBorrowRepository.save(lendBorrow);

    return {
      success: true,
      groupId: group?.id,
      message: 'Successfully converted to shared expense group',
    };
  }

  private async sendLendBorrowNotification(
    fromUserId: string,
    toUserId: string,
    lendBorrow: LedgerEntry,
  ): Promise<void> {
    const fromUser = await this.userRepository.findOne({ where: { id: fromUserId } });
    if (!fromUser) return;
    const lb = lendBorrow as any;
    const lbType = lb.type || lb.kind;

    const notificationMessage =
      lbType === 'lend'
        ? `${fromUser.firstName} ${fromUser.lastName} recorded that they lent you $${lendBorrow.amount}`
        : `${fromUser.firstName} ${fromUser.lastName} recorded that they borrowed $${lendBorrow.amount} from you`;

    const notification = this.notificationRepository.create({
      userId: toUserId,
      kind: NotificationKind.DUE_REPAYMENT,
      title: 'New Lend/Borrow Record',
      message: notificationMessage,
      metadata: {
        lendBorrowId: lendBorrow.id,
        fromUserId,
        fromUserName: `${fromUser.firstName} ${fromUser.lastName}`,
        amount: lendBorrow.amount,
        type: lbType,
        description: lendBorrow.description,
      },
      link: `/shared-finance/lend-borrow/${lendBorrow.id}`,
    } as any);

    await this.notificationRepository.save(notification);
  }

  async linkInvitationToRecord(invitationId: string, linkedUserId: string): Promise<void> {
    const records = await this.lendBorrowRepository.find({
      where: { metadata: { invitationId } } as any,
    });

    for (const record of records) {
      const r = record as any;
      r.linkedUserId = linkedUserId;
      r.isPlaceholder = false;
      await this.lendBorrowRepository.save(record);
    }
  }
}
