"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SessionsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const ua_parser_js_1 = require("ua-parser-js");
let SessionsService = class SessionsService {
    constructor(sessionRepository) {
        this.sessionRepository = sessionRepository;
    }
    async createSession(userId, userAgent, ipAddress, refreshToken) {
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
    async getActiveSessions(userId, currentSessionId) {
        const sessions = await this.sessionRepository.find({
            where: { userId, revokedAt: (0, typeorm_2.IsNull)() },
            order: { lastActiveAt: 'DESC' },
        });
        return sessions.map((session) => this.toResponseDto(session, session.id === currentSessionId));
    }
    async getSessionById(sessionId) {
        return this.sessionRepository.findOne({ where: { id: sessionId } });
    }
    async getSessionByRefreshToken(refreshToken) {
        return this.sessionRepository.findOne({
            where: { refreshTokenHash: refreshToken },
        });
    }
    async revokeSession(sessionId, userId) {
        const session = await this.sessionRepository.findOne({ where: { id: sessionId } });
        if (!session)
            throw new common_1.NotFoundException('Session not found');
        if (session.userId !== userId)
            throw new common_1.UnauthorizedException('You can only revoke your own sessions');
        session.revokedAt = new Date();
        await this.sessionRepository.save(session);
    }
    async revokeAllSessions(userId, exceptSessionId) {
        const sessions = await this.sessionRepository.find({
            where: { userId, revokedAt: (0, typeorm_2.IsNull)() },
        });
        const toRevoke = sessions.filter((s) => s.id !== exceptSessionId);
        const now = new Date();
        for (const s of toRevoke)
            s.revokedAt = now;
        await this.sessionRepository.save(toRevoke);
        return toRevoke.length;
    }
    async updateSessionActivity(sessionId) {
        await this.sessionRepository.update(sessionId, { lastActiveAt: new Date() });
    }
    async updateSessionRefreshToken(sessionId, refreshToken, tokenVersion) {
        await this.sessionRepository.update(sessionId, {
            refreshTokenHash: refreshToken,
            ...(tokenVersion !== undefined && { tokenVersion }),
        });
    }
    async invalidateSession(sessionId) {
        await this.sessionRepository.update(sessionId, { revokedAt: new Date() });
    }
    async cleanupExpiredSessions(daysInactive = 7) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysInactive);
        const expiredSessions = await this.sessionRepository.find({
            where: { lastActiveAt: (0, typeorm_2.LessThan)(cutoffDate), revokedAt: (0, typeorm_2.IsNull)() },
        });
        const now = new Date();
        for (const s of expiredSessions)
            s.revokedAt = now;
        await this.sessionRepository.save(expiredSessions);
        return expiredSessions.length;
    }
    async getUsersWithExpiredSessions(inactiveMinutes = 120) {
        const cutoffDate = new Date(Date.now() - inactiveMinutes * 60 * 1000);
        const expiredSessions = await this.sessionRepository
            .createQueryBuilder('session')
            .select('DISTINCT session.userId', 'userId')
            .where('session.lastActiveAt < :cutoffDate', { cutoffDate })
            .orWhere('session.revokedAt IS NOT NULL')
            .getRawMany();
        return expiredSessions.map((s) => s.userId);
    }
    parseUserAgent(userAgent) {
        const parser = new ua_parser_js_1.UAParser(userAgent);
        const result = parser.getResult();
        return {
            browser: result.browser.name || 'Unknown',
            browserVersion: result.browser.version || 'Unknown',
            os: result.os.name || 'Unknown',
            osVersion: result.os.version || 'Unknown',
            deviceType: this.determineDeviceType(result.device.type),
        };
    }
    determineDeviceType(deviceType) {
        if (!deviceType)
            return 'desktop';
        if (deviceType === 'mobile')
            return 'mobile';
        if (deviceType === 'tablet')
            return 'tablet';
        return 'unknown';
    }
    toResponseDto(session, isCurrent = false) {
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
};
exports.SessionsService = SessionsService;
exports.SessionsService = SessionsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Session)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], SessionsService);
//# sourceMappingURL=sessions.service.js.map