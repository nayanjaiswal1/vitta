import { SoftDeletableEntity } from '../common/base.entity';
import { UserRole } from './enums';
export interface UserWidgetConfig {
    id: string;
    kind: string;
    position: number;
    config?: Record<string, unknown>;
}
export declare class User extends SoftDeletableEntity {
    email: string;
    passwordHash: string;
    firstName: string;
    lastName: string;
    dateOfBirth: Date | null;
    photoUrl: string | null;
    phone: string | null;
    phoneVerified: boolean;
    role: UserRole;
    language: string;
    region: string;
    currency: string;
    isActive: boolean;
    isDemo: boolean;
    emailVerified: boolean;
    emailVerificationToken: string | null;
    emailVerificationExpiresAt: Date | null;
    passwordResetToken: string | null;
    passwordResetExpiresAt: Date | null;
    twoFactorSecret: string | null;
    twoFactorEnabled: boolean;
    lastLoginAt: Date | null;
    stripeCustomerId: string | null;
    isSuspended: boolean;
    suspensionReason: string | null;
    suspendedAt: Date | null;
    timezone: string;
    theme: string;
    analyticsEnabled: boolean;
    preferences: Record<string, unknown>;
    dashboardWidgets: UserWidgetConfig[];
    normalize(): void;
}
