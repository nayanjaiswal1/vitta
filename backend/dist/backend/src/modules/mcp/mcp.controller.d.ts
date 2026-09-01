import { Observable } from 'rxjs';
import { JwtService } from '@nestjs/jwt';
import { McpService } from './mcp.service';
import { ApiTokensService } from '@modules/api-tokens/api-tokens.service';
interface ToolCallRequest {
    tool: string;
    arguments: Record<string, any>;
}
export declare class McpController {
    private readonly mcpService;
    private readonly jwtService;
    private readonly apiTokensService;
    private readonly sseClients;
    constructor(mcpService: McpService, jwtService: JwtService, apiTokensService: ApiTokensService);
    listTools(auth: string, apiKey: string): Promise<{
        tools: {
            category: string;
            tools: {
                name: string;
                description: string;
                requires: string;
            }[];
        }[];
    }>;
    callTool(request: ToolCallRequest, auth: string, apiKey: string): Promise<{
        content: {
            type: string;
            text: string;
        }[];
    }>;
    sseStream(clientId: string): Observable<any>;
    healthCheck(): {
        status: string;
        server: string;
        version: string;
        transport: string;
        connectedClients: number;
    };
    private validateAuth;
}
export {};
