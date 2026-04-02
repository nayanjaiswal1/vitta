import {
  Controller,
  Post,
  Get,
  Body,
  Headers,
  HttpException,
  HttpStatus,
  Sse,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiBearerAuth } from '@nestjs/swagger';
import { Observable, Subject, interval, map, merge, takeUntil } from 'rxjs';
import { McpService } from './mcp.service';
import { JwtService } from '@nestjs/jwt';
import { ApiTokensService } from '@modules/api-tokens/api-tokens.service';

interface ToolCallRequest {
  tool: string;
  arguments: Record<string, any>;
}

interface SseEvent {
  event: string;
  data: any;
}

@Controller('mcp')
@ApiTags('MCP (AI Agent Protocol)')
export class McpController {
  private readonly sseClients: Map<string, Subject<SseEvent>> = new Map();

  constructor(
    private readonly mcpService: McpService,
    private readonly jwtService: JwtService,
    private readonly apiTokensService: ApiTokensService,
  ) {}

  @Get('tools')
  @ApiOperation({ summary: 'List all available MCP tools' })
  @ApiResponse({ status: 200, description: 'List of available tools' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async listTools(
    @Headers('authorization') auth: string,
    @Headers('x-agent-api-key') apiKey: string,
  ) {
    const session = this.validateAuth(auth, apiKey);
    if (!session) {
      throw new HttpException('Unauthorized', HttpStatus.UNAUTHORIZED);
    }

    return {
      tools: [
        {
          category: 'accounts',
          tools: [
            { name: 'accounts_list', description: 'List all accounts' },
            { name: 'account_get', description: 'Get account details' },
            { name: 'account_create', description: 'Create a new account' },
            { name: 'account_update_balance', description: 'Update account balance' },
          ],
        },
        {
          category: 'transactions',
          tools: [
            { name: 'transactions_list', description: 'List transactions with filters' },
            { name: 'transaction_create', description: 'Create a transaction' },
            { name: 'transaction_get_stats', description: 'Get income/expense statistics' },
            { name: 'transactions_bulk_create', description: 'Bulk create transactions' },
          ],
        },
        {
          category: 'categories',
          tools: [
            { name: 'categories_list', description: 'List categories (tree or flat)' },
            { name: 'category_create', description: 'Create a new category' },
          ],
        },
        {
          category: 'budgets',
          tools: [
            { name: 'budgets_list', description: 'List all budgets' },
            { name: 'budget_create', description: 'Create a new budget' },
            { name: 'budget_get_spent', description: 'Get budget spent amount' },
          ],
        },
        {
          category: 'groups',
          tools: [
            { name: 'groups_list', description: 'List all groups' },
            { name: 'group_create', description: 'Create a new group' },
            { name: 'group_add_member', description: 'Add a member to group' },
            { name: 'group_create_expense', description: 'Create group expense' },
            { name: 'group_settle_up', description: 'Settle debts between members' },
          ],
        },
        {
          category: 'analytics',
          tools: [
            { name: 'analytics_summary', description: 'Get financial analytics summary' },
            {
              name: 'analytics_financial_overview',
              description: 'Get complete financial overview',
            },
            { name: 'analytics_monthly_trends', description: 'Get monthly trends' },
          ],
        },
      ],
    };
  }

  @Post('call')
  @ApiOperation({ summary: 'Call an MCP tool' })
  @ApiHeader({ name: 'Authorization', description: 'Bearer token' })
  @ApiHeader({ name: 'x-agent-api-key', description: 'Agent API key' })
  @ApiResponse({ status: 200, description: 'Tool execution result' })
  @ApiResponse({ status: 400, description: 'Invalid request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async callTool(
    @Body() request: ToolCallRequest,
    @Headers('authorization') auth: string,
    @Headers('x-agent-api-key') apiKey: string,
  ) {
    const session = this.validateAuth(auth, apiKey);
    if (!session) {
      throw new HttpException('Unauthorized', HttpStatus.UNAUTHORIZED);
    }

    const { tool, arguments: args } = request;

    if (!tool) {
      throw new HttpException('Tool name is required', HttpStatus.BAD_REQUEST);
    }

    const server = this.mcpService.getServer();

    try {
      const result = await (server as any)._toolHandler(tool, args || {});
      return result;
    } catch (error) {
      throw new HttpException(
        `Tool execution failed: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Sse('stream')
  @ApiOperation({ summary: 'SSE stream for real-time MCP events' })
  @ApiHeader({ name: 'Authorization', description: 'Bearer token' })
  @ApiHeader({ name: 'x-agent-api-key', description: 'Agent API key' })
  @ApiResponse({ status: 200, description: 'SSE stream established' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  sseStream(
    @Headers('authorization') auth: string,
    @Headers('x-agent-api-key') apiKey: string,
    @Query('clientId') clientId: string,
  ): Observable<MessageEvent> {
    const session = this.validateAuth(auth, apiKey);
    if (!session) {
      throw new HttpException('Unauthorized', HttpStatus.UNAUTHORIZED);
    }

    const clientIdStr = clientId || `client_${Date.now()}`;
    const subject = new Subject<SseEvent>();
    this.sseClients.set(clientIdStr, subject);

    const keepAlive$ = interval(30000).pipe(
      map(() => ({ event: 'ping', data: { timestamp: Date.now() } })),
    );

    const events$ = subject
      .asObservable()
      .pipe(map((event) => new MessageEvent(event.event, { data: JSON.stringify(event.data) })));

    return merge(keepAlive$, events$).pipe(
      takeUntil({ unsubscribe: () => this.sseClients.delete(clientIdStr) }),
    );
  }

  @Get('health')
  @ApiOperation({ summary: 'Check MCP service health' })
  @ApiResponse({ status: 200, description: 'Service is healthy' })
  @ApiResponse({ status: 503, description: 'Service unavailable' })
  healthCheck() {
    const server = this.mcpService.getServer();
    return {
      status: 'ok',
      server: 'FMS AI Agent',
      version: '1.0.0',
      transport: 'stdio + http',
      connectedClients: this.sseClients.size,
    };
  }

  private validateAuth(auth: string, apiKey: string): any {
    if (apiKey) {
      if (apiKey.startsWith('fms_')) {
        const userToken = this.apiTokensService.validateToken(apiKey);
        if (userToken) {
          return {
            user: {
              userId: userToken.userId,
              email: userToken.user?.email || 'agent@system',
              role: 'agent',
              subscriptionTier: userToken.user?.subscriptionTier || 'enterprise',
            },
            permissions: userToken.scopes,
            tokenId: userToken.id,
          };
        }
      }
      return this.mcpService.validateApiKey(apiKey);
    }

    if (auth?.startsWith('Bearer ')) {
      const token = auth.substring(7);
      try {
        const payload = this.jwtService.verify(token);
        return {
          user: {
            userId: payload.sub || payload.id,
            email: payload.email,
            role: payload.role,
            subscriptionTier: payload.subscriptionTier,
          },
          permissions: ['read', 'write', 'delete', 'admin'],
        };
      } catch {
        return null;
      }
    }

    return null;
  }
}
