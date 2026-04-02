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
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { Observable, Subject, interval, map, merge, takeUntil } from 'rxjs';
import { JwtService } from '@nestjs/jwt';
import { McpService, McpSession } from './mcp.service';
import { ApiTokensService, TokenScope } from '@modules/api-tokens/api-tokens.service';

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
    const session = await this.validateAuth(auth, apiKey);
    if (!session) {
      throw new HttpException('Unauthorized', HttpStatus.UNAUTHORIZED);
    }

    return {
      tools: [
        {
          category: 'accounts',
          tools: [
            { name: 'accounts_list', description: 'List all accounts', requires: 'read' },
            { name: 'account_get', description: 'Get account details', requires: 'read' },
            { name: 'account_create', description: 'Create a new account', requires: 'write' },
            {
              name: 'account_update_balance',
              description: 'Update account balance',
              requires: 'write',
            },
          ],
        },
        {
          category: 'transactions',
          tools: [
            {
              name: 'transactions_list',
              description: 'List transactions with filters',
              requires: 'read',
            },
            { name: 'transaction_create', description: 'Create a transaction', requires: 'write' },
            {
              name: 'transaction_get_stats',
              description: 'Get income/expense statistics',
              requires: 'read',
            },
            {
              name: 'transactions_bulk_create',
              description: 'Bulk create transactions',
              requires: 'write',
            },
          ],
        },
        {
          category: 'categories',
          tools: [
            {
              name: 'categories_list',
              description: 'List categories (tree or flat)',
              requires: 'read',
            },
            { name: 'category_create', description: 'Create a new category', requires: 'write' },
          ],
        },
        {
          category: 'budgets',
          tools: [
            { name: 'budgets_list', description: 'List all budgets', requires: 'read' },
            { name: 'budget_create', description: 'Create a new budget', requires: 'write' },
            { name: 'budget_get_spent', description: 'Get budget spent amount', requires: 'read' },
          ],
        },
        {
          category: 'groups',
          tools: [
            { name: 'groups_list', description: 'List all groups', requires: 'read' },
            { name: 'group_create', description: 'Create a new group', requires: 'write' },
            { name: 'group_add_member', description: 'Add a member to group', requires: 'write' },
            {
              name: 'group_create_expense',
              description: 'Create group expense',
              requires: 'write',
            },
            {
              name: 'group_settle_up',
              description: 'Settle debts between members',
              requires: 'write',
            },
          ],
        },
        {
          category: 'analytics',
          tools: [
            {
              name: 'analytics_summary',
              description: 'Get financial analytics summary',
              requires: 'read',
            },
            {
              name: 'analytics_financial_overview',
              description: 'Get complete financial overview',
              requires: 'read',
            },
            {
              name: 'analytics_monthly_trends',
              description: 'Get monthly trends',
              requires: 'read',
            },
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
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async callTool(
    @Body() request: ToolCallRequest,
    @Headers('authorization') auth: string,
    @Headers('x-agent-api-key') apiKey: string,
  ) {
    const session = await this.validateAuth(auth, apiKey);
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
      let result: any;

      switch (tool) {
        case 'accounts_list':
          result = await this.mcpService.accountsList(session.user.userId, args || {});
          break;
        case 'account_get':
          result = await this.mcpService.accountGet(session.user.userId, args.id);
          break;
        case 'account_create':
          result = await this.mcpService.accountCreate(session.user.userId, args);
          break;
        case 'account_update_balance':
          result = await this.mcpService.accountUpdateBalance(session.user.userId, args);
          break;
        case 'transactions_list':
          result = await this.mcpService.transactionsList(session.user.userId, args || {});
          break;
        case 'transaction_create':
          result = await this.mcpService.transactionCreate(session.user.userId, args);
          break;
        case 'transaction_get_stats':
          result = await this.mcpService.transactionGetStats(session.user.userId, args);
          break;
        case 'transactions_bulk_create':
          result = await this.mcpService.transactionsBulkCreate(session.user.userId, args);
          break;
        case 'categories_list':
          result = await this.mcpService.categoriesList(session.user.userId, args || {});
          break;
        case 'category_create':
          result = await this.mcpService.categoryCreate(session.user.userId, args);
          break;
        case 'budgets_list':
          result = await this.mcpService.budgetsList(session.user.userId, args || {});
          break;
        case 'budget_create':
          result = await this.mcpService.budgetCreate(session.user.userId, args);
          break;
        case 'budget_get_spent':
          result = await this.mcpService.budgetGetSpent(session.user.userId, args.id);
          break;
        case 'groups_list':
          result = await this.mcpService.groupsList(session.user.userId);
          break;
        case 'group_create':
          result = await this.mcpService.groupCreate(session.user.userId, args);
          break;
        case 'group_add_member':
          result = await this.mcpService.groupAddMember(session.user.userId, args);
          break;
        case 'group_create_expense':
          result = await this.mcpService.groupCreateExpense(session.user.userId, args);
          break;
        case 'group_settle_up':
          result = await this.mcpService.groupSettleUp(session.user.userId, args);
          break;
        case 'analytics_summary':
          result = await this.mcpService.analyticsSummary(session.user.userId, args);
          break;
        case 'analytics_financial_overview':
          result = await this.mcpService.analyticsFinancialOverview(session.user.userId, args);
          break;
        case 'analytics_monthly_trends':
          result = await this.mcpService.analyticsMonthlyTrends(session.user.userId, args);
          break;
        default:
          throw new HttpException(`Unknown tool: ${tool}`, HttpStatus.BAD_REQUEST);
      }

      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      throw new HttpException(
        `Tool execution failed: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Sse('stream')
  @ApiOperation({ summary: 'SSE stream for real-time MCP events' })
  @ApiResponse({ status: 200, description: 'SSE stream established' })
  sseStream(@Query('clientId') clientId: string): Observable<MessageEvent> {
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
    return {
      status: 'ok',
      server: 'FMS AI Agent',
      version: '1.0.0',
      transport: 'http',
      connectedClients: this.sseClients.size,
    };
  }

  private async validateAuth(auth: string, apiKey: string): Promise<McpSession | null> {
    if (apiKey && apiKey.startsWith('fms_')) {
      const token = await this.mcpService.validateApiKey(apiKey);
      if (!token) {
        return null;
      }
      return {
        user: {
          userId: token.userId,
          email: token.user?.email || 'agent@system',
          role: 'agent',
          subscriptionTier: token.user?.subscriptionTier || 'enterprise',
        },
        tokenId: token.id,
        permissions: token.scopes,
      };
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

  private validateAuthSync(auth: string, apiKey: string): McpSession | null {
    if (apiKey && apiKey.startsWith('fms_')) {
      const token = this.apiTokensService.validateTokenSync(apiKey);
      if (!token) {
        return null;
      }
      return {
        user: {
          userId: token.userId,
          email: token.user?.email || 'agent@system',
          role: 'agent',
          subscriptionTier: token.user?.subscriptionTier || 'enterprise',
        },
        tokenId: token.id,
        permissions: token.scopes,
      };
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
