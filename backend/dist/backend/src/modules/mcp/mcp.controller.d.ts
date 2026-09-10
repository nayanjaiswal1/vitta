import { McpService } from './mcp.service';
interface ToolCallRequest {
    tool: string;
    arguments: Record<string, any>;
}
export declare class McpController {
    private readonly mcpService;
    constructor(mcpService: McpService);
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
    healthCheck(): {
        status: string;
        server: string;
        version: string;
        transport: string;
    };
}
export {};
