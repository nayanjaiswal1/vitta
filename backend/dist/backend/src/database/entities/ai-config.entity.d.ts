import { BaseEntity } from '../common/base.entity';
import { AIProvider } from './enums';
import { User } from './user.entity';
export declare class AiConfig extends BaseEntity {
    userId: string;
    user: User;
    provider: AIProvider;
    apiKey: string;
    modelOverride: string | null;
    apiEndpoint: string | null;
    timeout: number | null;
    modelParameters: Record<string, unknown> | null;
    features: string[];
    isActive: boolean;
    errorMessage: string | null;
    lastUsedAt: Date | null;
    extraConfig: Record<string, unknown> | null;
}
