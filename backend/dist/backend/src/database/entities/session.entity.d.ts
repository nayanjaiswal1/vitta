import { BaseEntity } from '../common/base.entity';
import { User } from './user.entity';
export interface SessionDeviceInfo {
    browser?: string;
    browserVersion?: string;
    os?: string;
    osVersion?: string;
    deviceType?: 'desktop' | 'mobile' | 'tablet' | 'unknown';
    manufacturer?: string;
    model?: string;
}
export declare class Session extends BaseEntity {
    userId: string;
    user: User;
    refreshTokenHash: string;
    tokenVersion: number;
    deviceInfo: SessionDeviceInfo;
    ipAddress: string | null;
    location: string | null;
    userAgent: string | null;
    lastActiveAt: Date;
    expiresAt: Date;
    revokedAt: Date | null;
    revokedReason: string | null;
}
