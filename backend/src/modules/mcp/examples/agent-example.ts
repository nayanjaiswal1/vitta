import { FmsMcpClient, FmsMcpAgent } from '../client';

async function exampleBasicUsage() {
  console.log('=== FMS MCP Client Basic Usage ===\n');

  const client = new FmsMcpClient({
    baseUrl: 'http://localhost:3000/api',
    apiKey: 'your-agent-api-key',
  });

  try {
    const health = await client.healthCheck();
    console.log('Health:', health);

    const tools = await client.listTools();
    console.log('\nAvailable Tools:');
    for (const category of tools) {
      console.log(`\n${category.category}:`);
      for (const tool of category.tools) {
        console.log(`  - ${tool.name}: ${tool.description}`);
      }
    }

    const result = await client.callTool('accounts_list', {});
    console.log('\nAccounts List Result:', result);
  } catch (error) {
    console.error('Error:', error.message);
  }
}

async function exampleAgentUsage() {
  console.log('\n\n=== FMS MCP Agent Usage ===\n');

  const agent = await FmsMcpAgent.create({
    baseUrl: 'http://localhost:3000/api',
    jwtToken: 'user-jwt-token',
  });

  await agent.initialize();

  console.log(
    'Tools initialized:',
    agent.getTools().map((t) => t.name),
  );

  const accounts = await agent.accounts();
  const accountList = await accounts.list({ type: 'BANK' });
  console.log('\nBank Accounts:', accountList);

  const transactions = await agent.transactions();
  const stats = await transactions.getStats('2024-01-01', '2024-12-31');
  console.log('\n2024 Transaction Stats:', stats);

  const analytics = await agent.analytics();
  const overview = await analytics.overview();
  console.log('\nFinancial Overview:', overview);
}

async function exampleNaturalLanguageQuery() {
  console.log('\n\n=== Natural Language Query Example ===\n');

  const agent = await FmsMcpAgent.create({
    baseUrl: 'http://localhost:3000/api',
    apiKey: 'your-agent-api-key',
  });

  await agent.initialize();

  async function processQuery(query: string) {
    console.log(`Query: "${query}"`);

    if (query.toLowerCase().includes('accounts') || query.toLowerCase().includes('balance')) {
      const result = await agent.accounts().list({ isActive: true });
      console.log('Result:', result);
    }

    if (query.toLowerCase().includes('budget') || query.toLowerCase().includes('spending')) {
      const budgets = await agent.budgets().list({ active: true });
      console.log('Active Budgets:', budgets);
    }

    if (query.toLowerCase().includes('expense') || query.toLowerCase().includes('transaction')) {
      const today = new Date().toISOString().split('T')[0];
      const monthStart = today.substring(0, 7) + '-01';
      const transactions = await agent
        .transactions()
        .list({ startDate: monthStart, endDate: today });
      console.log('Transactions:', transactions);
    }

    if (query.toLowerCase().includes('analytics') || query.toLowerCase().includes('overview')) {
      const today = new Date().toISOString().split('T')[0];
      const monthStart = today.substring(0, 7) + '-01';
      const summary = await agent.analytics().summary(monthStart, today);
      console.log('Analytics Summary:', summary);
    }

    console.log('---');
  }

  await processQuery('Show me my bank accounts');
  await processQuery('What is my spending this month?');
  await processQuery('Show my active budgets');
  await processQuery('Give me a financial overview');
}

async function exampleSseConnection() {
  console.log('\n\n=== SSE Stream Example ===\n');

  const client = new FmsMcpClient({
    baseUrl: 'http://localhost:3000/api',
    apiKey: 'your-agent-api-key',
  });

  const eventSource = await client.connectSse('my-client-id');

  agent.onSseEvent(eventSource, (event, data) => {
    console.log(`Event: ${event}`, data);
  });

  console.log('Connected to SSE stream. Waiting for events...');

  setTimeout(() => {
    eventSource.close();
    console.log('SSE connection closed');
  }, 60000);
}

exampleBasicUsage()
  .then(() => exampleAgentUsage())
  .then(() => exampleNaturalLanguageQuery())
  .catch(console.error);

export { exampleBasicUsage, exampleAgentUsage, exampleNaturalLanguageQuery, exampleSseConnection };
