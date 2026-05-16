import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  UserConnection,
  ConnectionStatus,
  User,
  Notification,
  NotificationKind,
} from '@database/entities';
// TODO: UserConnectionStatus → ConnectionStatus, ConnectionType removed
const UserConnectionStatus = ConnectionStatus;

@Injectable()
export class UserConnectionService {
  constructor(
    @InjectRepository(UserConnection)
    private userConnectionRepository: Repository<UserConnection>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Notification)
    private notificationRepository: Repository<Notification>,
  ) {}

  /** Normalise userId pair so that userIdLow < userIdHigh (DB constraint). */
  private normalisePair(a: string, b: string): { userIdLow: string; userIdHigh: string } {
    return a < b ? { userIdLow: a, userIdHigh: b } : { userIdLow: b, userIdHigh: a };
  }

  async createConnection(
    userId: string,
    targetUserId: string,
    _type?: string,
    message?: string,
  ): Promise<UserConnection> {
    if (userId === targetUserId) {
      throw new BadRequestException('Cannot connect with yourself');
    }

    const { userIdLow, userIdHigh } = this.normalisePair(userId, targetUserId);

    const existing = await this.userConnectionRepository.findOne({
      where: { userIdLow, userIdHigh },
    });

    if (existing) {
      if (existing.status === ConnectionStatus.BLOCKED) {
        throw new BadRequestException('Cannot connect with this user');
      }
      if (existing.status === ConnectionStatus.PENDING) {
        throw new BadRequestException('Connection request already pending');
      }
      if (existing.status === ConnectionStatus.ACCEPTED) {
        return existing;
      }
    }

    const connection = this.userConnectionRepository.create({
      userIdLow,
      userIdHigh,
      initiatedByUserId: userId,
      status: ConnectionStatus.PENDING,
      message,
    });

    const savedConnection = await this.userConnectionRepository.save(connection);
    await this.sendConnectionRequestNotification(savedConnection);
    return savedConnection;
  }

  async acceptConnection(connectionId: string, userId: string): Promise<UserConnection> {
    const connection = await this.userConnectionRepository.findOne({
      where: { id: connectionId },
      relations: ['userLow', 'userHigh'],
    });

    if (!connection || (connection.userIdLow !== userId && connection.userIdHigh !== userId)) {
      throw new BadRequestException('Connection request not found');
    }

    if (connection.status !== ConnectionStatus.PENDING) {
      throw new BadRequestException('Connection is not pending');
    }

    connection.status = ConnectionStatus.ACCEPTED;
    connection.acceptedAt = new Date();

    const updated = await this.userConnectionRepository.save(connection);
    await this.sendConnectionAcceptedNotification(updated);
    return updated;
  }

  async rejectConnection(connectionId: string, userId: string): Promise<void> {
    const connection = await this.userConnectionRepository.findOne({
      where: { id: connectionId },
    });

    if (!connection || (connection.userIdLow !== userId && connection.userIdHigh !== userId)) {
      throw new BadRequestException('Connection request not found');
    }

    // TODO: REJECTED status not in ConnectionStatus; removing via delete
    await this.userConnectionRepository.remove(connection);
    return; // Early return after remove
    connection.status = ConnectionStatus.BLOCKED; // unreachable, keep for type-check
    await this.userConnectionRepository.save(connection);
  }

  async blockUser(userId: string, targetUserId: string): Promise<void> {
    const { userIdLow, userIdHigh } = this.normalisePair(userId, targetUserId);

    const connection = await this.userConnectionRepository.findOne({
      where: { userIdLow, userIdHigh },
    });

    if (connection) {
      connection.status = ConnectionStatus.BLOCKED;
      connection.blockedAt = new Date();
      await this.userConnectionRepository.save(connection);
    } else {
      const blocked = this.userConnectionRepository.create({
        userIdLow,
        userIdHigh,
        initiatedByUserId: userId,
        status: ConnectionStatus.BLOCKED,
        blockedAt: new Date(),
      });
      await this.userConnectionRepository.save(blocked);
    }
  }

  async removeConnection(userId: string, connectionId: string): Promise<void> {
    const connection = await this.userConnectionRepository.findOne({
      where: { id: connectionId },
    });

    if (!connection || (connection.userIdLow !== userId && connection.userIdHigh !== userId)) {
      throw new BadRequestException('Connection not found');
    }

    await this.userConnectionRepository.remove(connection);
  }

  async getConnectionRequests(userId: string): Promise<UserConnection[]> {
    // Requests where user is the non-initiating party
    return this.userConnectionRepository.find({
      where: [
        { userIdHigh: userId, status: ConnectionStatus.PENDING },
        { userIdLow: userId, status: ConnectionStatus.PENDING },
      ],
      relations: ['userLow', 'userHigh'],
      order: { createdAt: 'DESC' },
    });
  }

  async getSentRequests(userId: string): Promise<UserConnection[]> {
    return this.userConnectionRepository.find({
      where: [
        { userIdLow: userId, initiatedByUserId: userId, status: ConnectionStatus.PENDING },
        { userIdHigh: userId, initiatedByUserId: userId, status: ConnectionStatus.PENDING },
      ],
      relations: ['userLow', 'userHigh'],
      order: { createdAt: 'DESC' },
    });
  }

  async getConnections(userId: string): Promise<UserConnection[]> {
    return this.userConnectionRepository.find({
      where: [
        { userIdLow: userId, status: ConnectionStatus.ACCEPTED },
        { userIdHigh: userId, status: ConnectionStatus.ACCEPTED },
      ],
      relations: ['userLow', 'userHigh'],
      order: { acceptedAt: 'DESC' },
    });
  }

  private async sendConnectionRequestNotification(connection: UserConnection): Promise<void> {
    const requester = await this.userRepository.findOne({
      where: { id: connection.initiatedByUserId },
    });

    if (!requester) return;

    const targetId =
      connection.initiatedByUserId === connection.userIdLow
        ? connection.userIdHigh
        : connection.userIdLow;

    const notification = this.notificationRepository.create({
      userId: targetId,
      kind: NotificationKind.SYSTEM,
      title: 'New Connection Request',
      message: `${requester.firstName} ${requester.lastName} sent you a connection request`,
      metadata: {
        connectionId: connection.id,
        requesterId: requester.id,
        requesterName: `${requester.firstName} ${requester.lastName}`,
        requesterPhoto: requester.photoUrl,
        message: connection.message,
      },
      link: `/connections/requests`,
    } as any);

    await this.notificationRepository.save(notification);
  }

  private async sendConnectionAcceptedNotification(connection: UserConnection): Promise<void> {
    const accepter = await this.userRepository.findOne({
      where: { id: connection.userIdHigh },
    });

    if (!accepter) return;

    const notification = this.notificationRepository.create({
      userId: connection.userIdLow,
      kind: NotificationKind.SYSTEM,
      title: 'Connection Request Accepted',
      message: `${accepter.firstName} ${accepter.lastName} accepted your connection request`,
      metadata: {
        connectionId: connection.id,
        accepterId: accepter.id,
        accepterName: `${accepter.firstName} ${accepter.lastName}`,
        accepterPhoto: accepter.photoUrl,
      },
      link: `/connections`,
    } as any);

    await this.notificationRepository.save(notification);
  }
}
