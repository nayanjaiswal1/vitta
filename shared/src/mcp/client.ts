export interface McpTool {
  name: string;
  description: string;
  inputSchema: Record<string, any>;
}

export interface McpToolCategory {
  category: string;
  tools: McpTool[];
}

export interface McpConfig {
  baseUrl: string;
  apiKey?: string;
  jwtToken?: string;
}

export interface McpToolCallResult {
  content: Array<{ type: string; text: string }>;
  isError?: boolean;
}

export class FmsMcpClient {
  private baseUrl: string;
  private apiKey?: string;
  private jwtToken?: string;

  constructor(config: McpConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, '');
    this.apiKey = config.apiKey;
    this.jwtToken = config.jwtToken;
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.apiKey) {
      headers['x-agent-api-key'] = this.apiKey;
    }

    if (this.jwtToken) {
      headers['Authorization'] = `Bearer ${this.jwtToken}`;
    }

    return headers;
  }

  async listTools(): Promise<McpToolCategory[]> {
    const response = await fetch(`${this.baseUrl}/mcp/tools`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to list tools: ${response.statusText}`);
    }

    const data = await response.json();
    return data.tools;
  }

  async callTool(toolName: string, args: Record<string, any> = {}): Promise<McpToolCallResult> {
    const response = await fetch(`${this.baseUrl}/mcp/call`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        tool: toolName,
        arguments: args,
      }),
    });

    if (!response.ok) {
      throw new Error(`Failed to call tool: ${response.statusText}`);
    }

    return response.json();
  }

  async healthCheck(): Promise<{ status: string; version: string }> {
    const response = await fetch(`${this.baseUrl}/mcp/health`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Health check failed: ${response.statusText}`);
    }

    return response.json();
  }

  async connectSse(clientId?: string): Promise<EventSource> {
    const params = clientId ? `?clientId=${clientId}` : '';
    const eventSource = new EventSource(`${this.baseUrl}/mcp/stream${params}`, {
      withCredentials: !!this.jwtToken,
    });

    return eventSource;
  }
}

export class FmsMcpAgent {
  private client: FmsMcpClient;
  private tools: Map<string, McpTool> = new Map();

  constructor(config: McpConfig) {
    this.client = new FmsMcpClient(config);
  }

  async initialize(): Promise<void> {
    const categories = await this.client.listTools();
    for (const category of categories) {
      for (const tool of category.tools) {
        this.tools.set(tool.name, tool);
      }
    }
  }

  getTools(): McpTool[] {
    return Array.from(this.tools.values());
  }

  getTool(name: string): McpTool | undefined {
    return this.tools.get(name);
  }

  async execute(toolName: string, args: Record<string, any> = {}): Promise<McpToolCallResult> {
    const tool = this.tools.get(toolName);
    if (!tool) {
      throw new Error(`Tool not found: ${toolName}`);
    }
    return this.client.callTool(toolName, args);
  }

  async accounts() {
    return {
      list: (args?: { type?: string; isActive?: boolean }) =>
        this.execute('accounts_list', args || {}),
      get: (id: string) => this.execute('account_get', { id }),
      create: (data: {
        name: string;
        type: string;
        balance?: number;
        currency?: string;
        bankName?: string;
      }) => this.execute('account_create', data),
      updateBalance: (id: string, amount: number, reason?: string) =>
        this.execute('account_update_balance', { id, amount, reason }),
    };
  }

  async transactions() {
    return {
      list: (args?: {
        accountId?: string;
        categoryId?: string;
        type?: string;
        startDate?: string;
        endDate?: string;
        limit?: number;
        offset?: number;
      }) => this.execute('transactions_list', args || {}),
      create: (data: {
        accountId: string;
        categoryId?: string;
        amount: number;
        description: string;
        date?: string;
        notes?: string;
        tags?: string[];
      }) => this.execute('transaction_create', data),
      getStats: (startDate: string, endDate: string, accountId?: string, groupId?: string) =>
        this.execute('transaction_get_stats', { startDate, endDate, accountId, groupId }),
      bulkCreate: (
        transactions: Array<{
          accountId: string;
          categoryId?: string;
          amount: number;
          description: string;
          date: string;
          notes?: string;
        }>,
      ) => this.execute('transactions_bulk_create', { transactions }),
    };
  }

  async categories() {
    return {
      list: (args?: { type?: string; tree?: boolean }) =>
        this.execute('categories_list', args || {}),
      create: (data: {
        name: string;
        type: string;
        icon?: string;
        color?: string;
        parentId?: string;
      }) => this.execute('category_create', data),
    };
  }

  async budgets() {
    return {
      list: (args?: { active?: boolean }) => this.execute('budgets_list', args || {}),
      create: (data: {
        name: string;
        amount: number;
        period: string;
        categoryId?: string;
        startDate?: string;
        alertThreshold?: number;
      }) => this.execute('budget_create', data),
      getSpent: (id: string) => this.execute('budget_get_spent', { id }),
    };
  }

  async groups() {
    return {
      list: () => this.execute('groups_list', {}),
      create: (data: { name: string; description?: string; currency?: string }) =>
        this.execute('group_create', data),
      addMember: (groupId: string, email: string, role?: string) =>
        this.execute('group_add_member', { groupId, email, role }),
      createExpense: (data: {
        groupId: string;
        description: string;
        amount: number;
        paidById: string;
        splitType?: string;
        splits?: Array<{ userId: string; amount: number }>;
      }) => this.execute('group_create_expense', data),
      settleUp: (groupId: string, fromUserId: string, toUserId: string, amount: number) =>
        this.execute('group_settle_up', { groupId, fromUserId, toUserId, amount }),
    };
  }

  async analytics() {
    return {
      summary: (startDate: string, endDate: string) =>
        this.execute('analytics_summary', { startDate, endDate }),
      overview: (asOfDate?: string) => this.execute('analytics_financial_overview', { asOfDate }),
      trends: (months?: number) => this.execute('analytics_monthly_trends', { months }),
    };
  }

  onSseEvent(eventSource: EventSource, callback: (event: string, data: any) => void): void {
    eventSource.addEventListener('ping', (event) => {
      callback('ping', JSON.parse(event.data));
    });

    eventSource.addEventListener('notification', (event) => {
      callback('notification', JSON.parse(event.data));
    });

    eventSource.onerror = (error) => {
      console.error('SSE error:', error);
    };
  }
}

export const createFmsAgent = (config: McpConfig): FmsMcpAgent => {
  return new FmsMcpAgent(config);
};

export default FmsMcpClient;
