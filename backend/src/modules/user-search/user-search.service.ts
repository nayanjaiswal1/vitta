import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not } from 'typeorm';
import { User, UserConnection, UserConnectionStatus, LendBorrow } from '@database/entities';
import { UserSearchDto, UserSearchResultDto } from './dto/user-search.dto';

@Injectable()
export class UserSearchService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(UserConnection)
    private userConnectionRepository: Repository<UserConnection>,
    @InjectRepository(LendBorrow)
    private lendBorrowRepository: Repository<LendBorrow>,
  ) {}

  async searchUsers(userId: string, searchDto: UserSearchDto): Promise<UserSearchResultDto[]> {
    const { searchTerm, searchType } = searchDto;

    // Validate search term length
    if (searchTerm.length < 3) {
      throw new BadRequestException('Search term must be at least 3 characters');
    }

    const results: UserSearchResultDto[] = [];

    if (searchType === 'email') {
      // Search by exact email
      const user = await this.userRepository.findOne({
        where: { email: searchTerm.toLowerCase() },
      });

      if (user) {
        const result = await this.buildUserSearchResult(userId, user);
        results.push(result);
      }
    } else if (searchType === 'phone') {
      // Search by phone number
      const users = await this.userRepository
        .createQueryBuilder('user')
        .where('user.phone = :phone', { phone: searchTerm })
        .getMany();

      for (const user of users) {
        const result = await this.buildUserSearchResult(userId, user);
        results.push(result);
      }
    } else if (searchType === 'name') {
      // Search by name (only among connections or allow partial search)
      const users = await this.userRepository
        .createQueryBuilder('user')
        .where(
          'LOWER(user.firstName) LIKE :term OR LOWER(user.lastName) LIKE :term OR LOWER(CONCAT(user.firstName, \' \', user.lastName)) LIKE :term',
          { term: `%${searchTerm.toLowerCase()}%` },
        )
        .andWhere('user.id != :userId', { userId })
        .andWhere('user.isActive = :isActive', { isActive: true })
        .limit(10)
        .getMany();

      for (const user of users) {
        const result = await this.buildUserSearchResult(userId, user);
        results.push(result);
      }
    }

    return results;
  }

  private async buildUserSearchResult(
    currentUserId: string,
    targetUser: User,
  ): Promise<UserSearchResultDto> {
    // Prevent adding yourself
    if (currentUserId === targetUser.id) {
      throw new BadRequestException('You cannot add yourself');
    }

    // Check if user is active
    if (!targetUser.isActive) {
      return {
        status: 'USER_INACTIVE',
        user: {
          id: targetUser.id,
          firstName: targetUser.firstName,
          lastName: targetUser.lastName,
          email: targetUser.email,
          photo: targetUser.photo,
          isVerified: targetUser.emailVerified,
        },
        canAddDirectly: false,
        canAddAsPlaceholder: true,
      };
    }

    // Check connection status
    const connection = await this.checkConnection(currentUserId, targetUser.id);

    if (connection && connection.status === UserConnectionStatus.ACCEPTED) {
      // Existing friend
      const sharedHistory = await this.getSharedHistory(currentUserId, targetUser.id);

      return {
        status: 'EXISTING_FRIEND',
        user: {
          id: targetUser.id,
          firstName: targetUser.firstName,
          lastName: targetUser.lastName,
          email: targetUser.email,
          photo: targetUser.photo,
          isVerified: targetUser.emailVerified,
        },
        connection: {
          id: connection.id,
          type: connection.type,
          status: connection.status,
          since: connection.acceptedAt || connection.createdAt,
        },
        canAddDirectly: true,
        sharedHistory,
      };
    }

    // User exists but not a friend
    return {
      status: 'USER_EXISTS_NOT_FRIEND',
      user: {
        id: targetUser.id,
        firstName: targetUser.firstName,
        lastName: targetUser.lastName,
        email: targetUser.email,
        photo: targetUser.photo,
        isVerified: targetUser.emailVerified,
      },
      canAddDirectly: false,
      requiresInvitation: true,
      canAddAsPlaceholder: true,
    };
  }

  async checkConnection(userId: string, targetUserId: string): Promise<UserConnection | null> {
    const connection = await this.userConnectionRepository.findOne({
      where: [
        { userId, connectedUserId: targetUserId },
        { userId: targetUserId, connectedUserId: userId },
      ],
    });

    return connection;
  }

  async getConnections(userId: string): Promise<User[]> {
    const connections = await this.userConnectionRepository.find({
      where: [
        { userId, status: UserConnectionStatus.ACCEPTED },
        { connectedUserId: userId, status: UserConnectionStatus.ACCEPTED },
      ],
      relations: ['user', 'connectedUser'],
    });

    const connectedUsers = connections.map((conn) =>
      conn.userId === userId ? conn.connectedUser : conn.user,
    );

    return connectedUsers;
  }

  private async getSharedHistory(
    userId: string,
    targetUserId: string,
  ): Promise<{ totalExpenses: number; totalAmount: number; lastExpense?: Date }> {
    const records = await this.lendBorrowRepository.find({
      where: [
        { userId, linkedUserId: targetUserId },
        { userId: targetUserId, linkedUserId: userId },
      ],
      order: { date: 'DESC' },
    });

    const totalExpenses = records.length;
    const totalAmount = records.reduce((sum, record) => sum + Number(record.amount), 0);
    const lastExpense = records.length > 0 ? records[0].date : undefined;

    return {
      totalExpenses,
      totalAmount: Number(totalAmount.toFixed(2)),
      lastExpense,
    };
  }

  async validateDuplicate(userId: string, email: string, linkedUserId?: string): Promise<void> {
    const existing = await this.lendBorrowRepository.findOne({
      where: [
        { userId, personEmail: email, status: Not('settled') },
        linkedUserId ? { userId, linkedUserId, status: Not('settled') } : null,
      ].filter(Boolean) as any,
    });

    if (existing) {
      throw new BadRequestException('You already have an active record with this person');
    }
  }
}
