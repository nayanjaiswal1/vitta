import { ApiTokenScope } from '@database/entities';
export { ApiTokenScope as TokenScope };
export declare class CreateApiTokenDto {
    name: string;
    scopes: ApiTokenScope[];
    expiresAt?: string;
}
export declare class UpdateApiTokenDto {
    name?: string;
    scopes?: ApiTokenScope[];
    expiresAt?: string;
    isActive?: boolean;
}
export declare class ApiTokenResponseDto {
    id: string;
    name: string;
    token?: string;
    tokenPrefix: string;
    scopes: ApiTokenScope[];
    expiresAt: Date | null;
    isActive: boolean;
    lastUsedAt: Date | null;
    createdAt: Date;
}
export declare class ApiTokenListResponseDto {
    tokens: ApiTokenResponseDto[];
    total: number;
}
