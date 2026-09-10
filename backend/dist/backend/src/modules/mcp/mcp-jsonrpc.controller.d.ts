import { Request, Response } from 'express';
import { McpService } from './mcp.service';
export declare class McpJsonRpcController {
    private readonly mcpService;
    constructor(mcpService: McpService);
    handlePost(req: Request, res: Response): Promise<void>;
    handleGet(req: Request, res: Response): Promise<void>;
    handleDelete(req: Request, res: Response): Promise<void>;
    private handle;
    private callToolSafely;
}
