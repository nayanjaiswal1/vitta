import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  UserConnection,
  UserConnectionStatus,
  ConnectionType,
  User,
  Notification,
  NotificationType,
} from '@database/entities';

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

  async createConnection(
    userId: string,
    targetUserId: string,
    type: ConnectionType,
    message?: string,
  ): Promise<UserConnection> {
    // Prevent self-connection
    if (userId === targetUserId) {
      throw new BadRequestException('Cannot connect with yourself');
    }

    // Check if connection already exists
    const existing = await this.userConnectionRepository.findOne({
      where: [
        { userId, connectedUserId: targetUserId },
        { userId: targetUserId, connectedUserId: userId },
      ],
    });

    if (existing) {
      if (existing.status === UserConnectionStatus.BLOCKED) {
        throw new BadRequestException('Cannot connect with this user');
      }
      if (existing.status === UserConnectionStatus.PENDING) {
        throw new BadRequestException('Connection request already pending');
      }
      if (existing.status === UserConnectionStatus.ACCEPTED) {
        return existing; // Already connected
      }
    }

    // Create new connection
    const connection = this.userConnectionRepository.create({
      userId,
      connectedUserId: targetUserId,
      status: UserConnectionStatus.PENDING,
      type,
      message,
    });

    const savedConnection = await this.userConnectionRepository.save(connection);

    // Send notification to target user
    await this.sendConnectionRequestNotification(savedConnection);

    return savedConnection;
  }

  async acceptConnection(connectionId: string, userId: string): Promise<UserConnection> {
    const connection = await this.userConnectionRepository.findOne({
      where: { id: connectionId, connectedUserId: userId },
      relations: ['user'],
    });

    if (!connection) {
      throw new BadRequestException('Connection request not found');
    }

    if (connection.status !== UserConnectionStatus.PENDING) {
      throw new BadRequestException('Connection is not pending');
    }

    connection.status = UserConnectionStatus.ACCEPTED;
    connection.acceptedAt = new Date();

    const updated = await this.userConnectionRepository.save(connection);

    // Notify the requester
    await this.sendConnectionAcceptedNotification(updated);

    return updated;
  }

  async rejectConnection(connectionId: string, userId: string): Promise<void> {
    const connection = await this.userConnectionRepository.findOne({
      where: { id: connectionId, connectedUserId: userId },
    });

    if (!connection) {
      throw new BadRequestException('Connection request not found');
    }

    connection.status = UserConnectionStatus.REJECTED;
    connection.rejectedAt = new Date();

    await this.userConnectionRepository.save(connection);
  }

  async blockUser(userId: string, targetUserId: string): Promise<void> {
    const connection = await this.userConnectionRepository.findOne({
      where: [
        { userId, connectedUserId: targetUserId },
        { userId: targetUserId, connectedUserId: userId },
      ],
    });

    if (connection) {
      connection.status = UserConnectionStatus.BLOCKED;
      await this.userConnectionRepository.save(connection);
    } else {
      // Create new blocked connection
      const blocked = this.userConnectionRepository.create({
        userId,
        connectedUserId: targetUserId,
        status: UserConnectionStatus.BLOCKED,
        type: ConnectionType.FRIEND,
      });
      await this.userConnectionRepository.save(blocked);
    }
  }

  async removeConnection(userId: string, connectionId: string): Promise<void> {
    const connection = await this.userConnectionRepository.findOne({
      where: [
        { id: connectionId, userId },
        { id: connectionId, connectedUserId: userId },
      ],
    });

    if (!connection) {
      throw new BadRequestException('Connection not found');
    }

    await this.userConnectionRepository.remove(connection);
  }

  async getConnectionRequests(userId: string): Promise<UserConnection[]> {
    return this.userConnectionRepository.find({
      where: {
        connectedUserId: userId,
        status: UserConnectionStatus.PENDING,
      },
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
  }

  async getSentRequests(userId: string): Promise<UserConnection[]> {
    return this.userConnectionRepository.find({
      where: {
        userId,
        status: UserConnectionStatus.PENDING,
      },
      relations: ['connectedUser'],
      order: { createdAt: 'DESC' },
    });
  }

  async getConnections(userId: string): Promise<UserConnection[]> {
    return this.userConnectionRepository.find({
      where: [
        { userId, status: UserConnectionStatus.ACCEPTED },
        { connectedUserId: userId, status: UserConnectionStatus.ACCEPTED },
      ],
      relations: ['user', 'connectedUser'],
      order: { acceptedAt: 'DESC' },
    });
  }

  private async sendConnectionRequestNotification(connection: UserConnection): Promise<void> {
    const requester = await this.userRepository.findOne({
      where: { id: connection.userId },
    });

    if (!requester) return;

    const notification = this.notificationRepository.create({
      userId: connection.connectedUserId,
      type: NotificationType.SYSTEM,
      title: 'New Connection Request',
      message: `${requester.firstName} ${requester.lastName} sent you a connection request`,
      data: {
        connectionId: connection.id,
        requesterId: requester.id,
        requesterName: `${requester.firstName} ${requester.lastName}`,
        requesterPhoto: requester.photo,
        message: connection.message,
      },
      link: `/connections/requests`,
    });

    await this.notificationRepository.save(notification);
  }

  private async sendConnectionAcceptedNotification(connection: UserConnection): Promise<void> {
    const accepter = await this.userRepository.findOne({
      where: { id: connection.connectedUserId },
    });

    if (!accepter) return;

    const notification = this.notificationRepository.create({
      userId: connection.userId,
      type: NotificationType.SYSTEM,
      title: 'Connection Request Accepted',
      message: `${accepter.firstName} ${accepter.lastName} accepted your connection request`,
      data: {
        connectionId: connection.id,
        accepterId: accepter.id,
        accepterName: `${accepter.firstName} ${accepter.lastName}`,
        accepterPhoto: accepter.photo,
      },
      link: `/connections`,
    });

    await this.notificationRepository.save(notification);
  }
}
