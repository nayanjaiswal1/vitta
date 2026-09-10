import { Controller, Post, Get, Body, Headers, HttpException, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { Public } from '@common/decorators/public.decorator';
import { McpService } from './mcp.service';

interface ToolCallRequest {
  tool: string;
  arguments: Record<string, any>;
}

/**
 * Legacy REST shape, kept for existing agents configured against it. New MCP clients
 * (Claude Desktop, claude.ai) should use the spec-compliant JSON-RPC transport at
 * POST /mcp (see mcp-jsonrpc.controller.ts), which also supports OAuth.
 *
 * @Public() — this controller does its own auth via McpService.authenticate() (the
 * `fms_` API token, via x-agent-api-key or Authorization header), which is a different
 * credential than the app-wide session JWT the global JwtAuthGuard checks. Without this,
 * every request here 401s before reaching the handler regardless of a valid API key.
 */
@Public()
@Controller('mcp/v1')
@ApiTags('MCP (AI Agent Protocol) - legacy REST')
export class McpController {
  constructor(private readonly mcpService: McpService) {}

  @Get('tools')
  @ApiOperation({ summary: 'List all available MCP tools' })
  @ApiResponse({ status: 200, description: 'List of available tools' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async listTools(
    @Headers('authorization') auth: string,
    @Headers('x-agent-api-key') apiKey: string,
  ) {
    const session = await this.mcpService.authenticate(auth, apiKey);
    if (!session) {
      throw new HttpException('Unauthorized', HttpStatus.UNAUTHORIZED);
    }

    return this.mcpService.listToolsByCategory();
  }

  @Post('call')
  @ApiOperation({ summary: 'Call an MCP tool' })
  @ApiHeader({ name: 'Authorization', description: 'Bearer fms_<token>' })
  @ApiHeader({ name: 'x-agent-api-key', description: 'Agent API key' })
  @ApiResponse({ status: 200, description: 'Tool execution result' })
  @ApiResponse({ status: 400, description: 'Invalid request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async callTool(
    @Body() request: ToolCallRequest,
    @Headers('authorization') auth: string,
    @Headers('x-agent-api-key') apiKey: string,
  ) {
    const session = await this.mcpService.authenticate(auth, apiKey);
    if (!session) {
      throw new HttpException('Unauthorized', HttpStatus.UNAUTHORIZED);
    }

    const { tool, arguments: args } = request;

    if (!tool) {
      throw new HttpException('Tool name is required', HttpStatus.BAD_REQUEST);
    }

    const requiredScopes = this.mcpService.getToolRequiredScopes(tool);
    const hasPermission = requiredScopes.every(
      (scope) => session.permissions.includes(scope) || session.permissions.includes('admin'),
    );

    if (!hasPermission) {
      throw new HttpException(
        `Forbidden: requires ${requiredScopes.join(' or ')} permission`,
        HttpStatus.FORBIDDEN,
      );
    }

    try {
      const result = await this.mcpService.callTool(tool, args || {}, session);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        `Tool execution failed: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('health')
  @ApiOperation({ summary: 'Check MCP service health' })
  @ApiResponse({ status: 200, description: 'Service is healthy' })
  healthCheck() {
    return { status: 'ok', server: 'FMS AI Agent', version: '1.0.0', transport: 'http' };
  }
}
