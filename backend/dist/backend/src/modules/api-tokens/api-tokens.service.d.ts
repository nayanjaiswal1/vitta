import { Repository } from 'typeorm';
import { ApiToken, ApiTokenScope } from '@database/entities';
import { CreateApiTokenDto, UpdateApiTokenDto } from './dto/api-token.dto';
export declare class ApiTokensService {
    private apiTokenRepository;
    private readonly logger;
    private generateToken;
    constructor(apiTokenRepository: Repository<ApiToken>);
    create(userId: string, dto: CreateApiTokenDto): Promise<ApiToken & {
        rawToken: string;
    }>;
    findAllByUser(userId: string): Promise<ApiToken[]>;
    findOne(id: string, userId: string): Promise<ApiToken>;
    update(id: string, userId: string, dto: UpdateApiTokenDto): Promise<ApiToken>;
    revoke(id: string, userId: string): Promise<void>;
    revokeByRawToken(rawToken: string): Promise<void>;
    delete(id: string, userId: string): Promise<void>;
    validateToken(tokenString: string): Promise<ApiToken | null>;
    hasScope(token: ApiToken, requiredScopes: ApiTokenScope[]): boolean;
    getStats(userId: string): Promise<{
        total: number;
        active: number;
        expired: number;
    }>;
}
