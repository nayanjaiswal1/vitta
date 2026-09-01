import { Repository } from 'typeorm';
import { Session } from '@database/entities';
import { SessionResponseDto } from './dto/session-response.dto';
export declare class SessionsService {
    private sessionRepository;
    constructor(sessionRepository: Repository<Session>);
    createSession(userId: string, userAgent: string, ipAddress: string, refreshToken: string): Promise<Session>;
    getActiveSessions(userId: string, currentSessionId?: string): Promise<SessionResponseDto[]>;
    getSessionById(sessionId: string): Promise<Session | null>;
    getSessionByRefreshToken(refreshToken: string): Promise<Session | null>;
    revokeSession(sessionId: string, userId: string): Promise<void>;
    revokeAllSessions(userId: string, exceptSessionId?: string): Promise<number>;
    updateSessionActivity(sessionId: string): Promise<void>;
    updateSessionRefreshToken(sessionId: string, refreshToken: string, tokenVersion?: number): Promise<void>;
    invalidateSession(sessionId: string): Promise<void>;
    cleanupExpiredSessions(daysInactive?: number): Promise<number>;
    getUsersWithExpiredSessions(inactiveMinutes?: number): Promise<string[]>;
    private parseUserAgent;
    private determineDeviceType;
    private toResponseDto;
}
