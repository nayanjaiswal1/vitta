import { User } from '@database/entities';
import { ApiTokensService } from './api-tokens.service';
import { CreateApiTokenDto, UpdateApiTokenDto, ApiTokenResponseDto } from './dto/api-token.dto';
export declare class ApiTokensController {
    private readonly apiTokensService;
    constructor(apiTokensService: ApiTokensService);
    create(user: User, dto: CreateApiTokenDto): Promise<ApiTokenResponseDto>;
    findAll(user: User): Promise<ApiTokenResponseDto[]>;
    getStats(user: User): Promise<{
        total: number;
        active: number;
        expired: number;
    }>;
    findOne(user: User, id: string): Promise<{
        id: string;
        name: string;
        tokenPrefix: string;
        scopes: import("@database/entities").ApiTokenScope[];
        expiresAt: Date;
        isActive: boolean;
        lastUsedAt: Date;
        createdAt: Date;
    }>;
    update(user: User, id: string, dto: UpdateApiTokenDto): Promise<{
        id: string;
        name: string;
        tokenPrefix: string;
        scopes: import("@database/entities").ApiTokenScope[];
        expiresAt: Date;
        isActive: boolean;
        lastUsedAt: Date;
        createdAt: Date;
    }>;
    delete(user: User, id: string): Promise<void>;
    revoke(user: User, id: string): Promise<{
        message: string;
    }>;
}
