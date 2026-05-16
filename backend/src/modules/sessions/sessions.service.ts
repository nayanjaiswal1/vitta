import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, IsNull } from 'typeorm';
import { Session, SessionDeviceInfo } from '@database/entities';
import { SessionResponseDto } from './dto/session-response.dto';
import { UAParser } from 'ua-parser-js';

@Injectable()
export class SessionsService {
  constructor(
    @InjectRepository(Session)
    private sessionRepository: Repository<Session>,
  ) {}

  async createSession(
    userId: string,
    userAgent: string,
    ipAddress: string,
    refreshToken: string,
  ): Promise<Session> {
    const deviceInfo = this.parseUserAgent(userAgent);

    const session = this.sessionRepository.create({
      userId,
      deviceInfo,
      ipAddress,
      userAgent,
      location: undefined,
      lastActiveAt: new Date(),
      refreshTokenHash: refreshToken,
      tokenVersion: 1,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });

    return this.sessionRepository.save(session);
  }

  async getActiveSessions(
    userId: string,
    currentSessionId?: string,
  ): Promise<SessionResponseDto[]> {
    const sessions = await this.sessionRepository.find({
      where: { userId, revokedAt: IsNull() },
      order: { lastActiveAt: 'DESC' },
    });

    return sessions.map((session) => this.toResponseDto(session, session.id === currentSessionId));
  }

  async getSessionById(sessionId: string): Promise<Session | null> {
    return this.sessionRepository.findOne({ where: { id: sessionId } });
  }

  async getSessionByRefreshToken(refreshToken: string): Promise<Session | null> {
    return this.sessionRepository.findOne({
      where: { refreshTokenHash: refreshToken },
    });
  }

  async revokeSession(sessionId: string, userId: string): Promise<void> {
    const session = await this.sessionRepository.findOne({ where: { id: sessionId } });

    if (!session) throw new NotFoundException('Session not found');
    if (session.userId !== userId)
      throw new UnauthorizedException('You can only revoke your own sessions');

    session.revokedAt = new Date();
    await this.sessionRepository.save(session);
  }

  async revokeAllSessions(userId: string, exceptSessionId?: string): Promise<number> {
    const sessions = await this.sessionRepository.find({
      where: { userId, revokedAt: IsNull() },
    });

    const toRevoke = sessions.filter((s) => s.id !== exceptSessionId);
    const now = new Date();
    for (const s of toRevoke) s.revokedAt = now;
    await this.sessionRepository.save(toRevoke);

    return toRevoke.length;
  }

  async updateSessionActivity(sessionId: string): Promise<void> {
    await this.sessionRepository.update(sessionId, { lastActiveAt: new Date() });
  }

  async updateSessionRefreshToken(
    sessionId: string,
    refreshToken: string,
    tokenVersion?: number,
  ): Promise<void> {
    await this.sessionRepository.update(sessionId, {
      refreshTokenHash: refreshToken,
      ...(tokenVersion !== undefined && { tokenVersion }),
    });
  }

  async invalidateSession(sessionId: string): Promise<void> {
    await this.sessionRepository.update(sessionId, { revokedAt: new Date() });
  }

  async cleanupExpiredSessions(daysInactive: number = 7): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysInactive);

    const expiredSessions = await this.sessionRepository.find({
      where: { lastActiveAt: LessThan(cutoffDate), revokedAt: IsNull() },
    });

    const now = new Date();
    for (const s of expiredSessions) s.revokedAt = now;
    await this.sessionRepository.save(expiredSessions);

    return expiredSessions.length;
  }

  async getUsersWithExpiredSessions(inactiveMinutes: number = 120): Promise<string[]> {
    const cutoffDate = new Date(Date.now() - inactiveMinutes * 60 * 1000);

    const expiredSessions = await this.sessionRepository
      .createQueryBuilder('session')
      .select('DISTINCT session.userId', 'userId')
      .where('session.lastActiveAt < :cutoffDate', { cutoffDate })
      .orWhere('session.revokedAt IS NOT NULL')
      .getRawMany();

    return expiredSessions.map((s) => s.userId);
  }

  private parseUserAgent(userAgent: string): SessionDeviceInfo {
    const parser = new UAParser(userAgent);
    const result = parser.getResult();

    return {
      browser: result.browser.name || 'Unknown',
      browserVersion: result.browser.version || 'Unknown',
      os: result.os.name || 'Unknown',
      osVersion: result.os.version || 'Unknown',
      deviceType: this.determineDeviceType(result.device.type),
    };
  }

  private determineDeviceType(deviceType?: string): 'desktop' | 'mobile' | 'tablet' | 'unknown' {
    if (!deviceType) return 'desktop';
    if (deviceType === 'mobile') return 'mobile';
    if (deviceType === 'tablet') return 'tablet';
    return 'unknown';
  }

  private toResponseDto(session: Session, isCurrent: boolean = false): SessionResponseDto {
    return {
      id: session.id,
      deviceInfo: session.deviceInfo,
      ipAddress: session.ipAddress,
      location: session.location,
      lastActiveAt: session.lastActiveAt,
      createdAt: session.createdAt,
      isActive: session.revokedAt === null,
      isCurrent,
    };
  }
}
