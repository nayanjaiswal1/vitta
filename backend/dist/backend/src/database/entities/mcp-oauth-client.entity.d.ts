import { BaseEntity } from '../common/base.entity';
export declare class McpOAuthClient extends BaseEntity {
    clientId: string;
    clientName: string;
    redirectUris: string[];
    scopes: string[];
}
