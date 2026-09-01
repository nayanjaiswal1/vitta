import { SessionDeviceInfo } from '@database/entities';
export declare class SessionResponseDto {
    id: string;
    deviceInfo: SessionDeviceInfo;
    ipAddress: string | null;
    location?: string | null;
    lastActiveAt: Date;
    createdAt: Date;
    isActive: boolean;
    isCurrent?: boolean;
}
