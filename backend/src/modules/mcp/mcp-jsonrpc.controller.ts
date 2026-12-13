import { Controller, Delete, Get, Post, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { Public } from '@common/decorators/public.decorator';
import { MCP_TOOLS, McpService, McpSession } from './mcp.service';

/**
 * Spec-compliant MCP transport: single JSON-RPC 2.0 endpoint at /mcp (`initialize`,
 * `tools/list`, `tools/call` are all handled by the SDK's Server + StreamableHTTP
 * transport). This is what Claude Desktop / claude.ai connect to as a remote MCP
 * connector — auth is OAuth-issued or manually-created `fms_` API tokens (see
 * McpOAuthController and McpService.authenticate); there is no session state between
 * requests (`sessionIdGenerator: undefined`), so a fresh Server+transport pair is built
 * per request and torn down when the response closes.
 *
 * @Public() — auth here is the MCP bearer token, checked inside handle() so a missing
 * one gets the spec-required WWW-Authenticate discovery header, not the app's generic
 * session-JWT 401 from the global guard.
 */
@Public()
@Controller('mcp')
export class McpJsonRpcController {
  constructor(
    private readonly mcpService: McpService,
    private readonly configService: ConfigService,
  ) {}

  @Post()
  async handlePost(@Req() req: Request, @Res({ passthrough: false }) res: Response) {
    await this.handle(req, res);
  }

  @Get()
  async handleGet(@Req() req: Request, @Res({ passthrough: false }) res: Response) {
    await this.handle(req, res);
  }

  @Delete()
  async handleDelete(@Req() req: Request, @Res({ passthrough: false }) res: Response) {
    await this.handle(req, res);
  }

  private async handle(req: Request, res: Response) {
    const session = await this.mcpService.authenticate(
      req.headers['authorization'] as string | undefined,
      undefined,
    );
    if (!session) {
      // Same issuer as McpOAuthController: behind a TLS-terminating proxy req.protocol can be http.
      const issuer =
        this.configService.get<string>('app.backendUrl') || `${req.protocol}://${req.get('host')}`;
      res.setHeader(
        'WWW-Authenticate',
        `Bearer resource_metadata="${issuer}/.well-known/oauth-protected-resource/mcp"`,
      );
      res.status(401).json({ error: 'unauthorized' });
      return;
    }

    const server = new Server(
      { name: 'vitta', version: '1.0.0' },
      {
        capabilities: { tools: {} },
        instructions:
          "Vitta: the user's personal finance data only (accounts, transactions, invoices, spending). It holds no notes, learning or clipboard data.",
      },
    );

    server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: MCP_TOOLS.map((t) => ({
        name: t.name,
        description: t.description,
        inputSchema: t.inputSchema,
      })),
    }));

    server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;
      return this.callToolSafely(name, (args as Record<string, any>) || {}, session);
    });

    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on('close', () => {
      transport.close();
      server.close();
    });

    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  }

  private async callToolSafely(name: string, args: Record<string, any>, session: McpSession) {
    const requiredScopes = this.mcpService.getToolRequiredScopes(name);
    const hasPermission = requiredScopes.every(
      (scope) => session.permissions.includes(scope) || session.permissions.includes('admin'),
    );
    if (!hasPermission) {
      return {
        content: [
          { type: 'text', text: `Forbidden: requires ${requiredScopes.join(' or ')} permission` },
        ],
        isError: true,
      };
    }

    try {
      const result = await this.mcpService.callToolSafely(name, args, session);
      return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
    } catch (error: any) {
      return {
        content: [{ type: 'text', text: `Tool execution failed: ${error.message}` }],
        isError: true,
      };
    }
  }
}
