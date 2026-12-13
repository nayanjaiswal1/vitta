const SERVER_NAME = 'vitta';

function isLocalUrl(url: string): boolean {
  const host = new URL(url).hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

/**
 * Markdown an AI tool fetches and follows to register the Vitta connector in itself. The Settings
 * "Connect your AI tool" button copies a one-line prompt pointing here (frontend
 * `features/settings/lib/mcp-setup-prompt.ts`). The verify step calls `analytics_summary`, so
 * renaming that tool breaks setup: mcp-oauth.controller.spec.ts checks it still exists.
 */
export function buildAgentSetupDoc(connectorUrl: string): string {
  const localNote = isLocalUrl(connectorUrl)
    ? '\nThis URL is a localhost address: it only works for tools running on this same machine, not for cloud clients (Claude.ai, ChatGPT).\n'
    : '';

  return `# Set up Vitta for the user

Register the Vitta connector (a remote MCP server for the user's personal finance data) in the AI tool you are running in.

Server name: ${SERVER_NAME}
URL: ${connectorUrl}
Transport: streamable HTTP, sign-in via OAuth in the browser. Never ask me for, or store, a password or token.
${localNote}
Steps:
1. Work out which tool you are (Claude Code, Codex CLI, Cursor, VS Code, Claude Desktop, other) and register the server with its own mechanism:
   - Claude Code: run \`claude mcp add --transport http ${SERVER_NAME} ${connectorUrl}\`, then ask me to run \`/mcp\`, pick "${SERVER_NAME}" and choose Authenticate.
   - Codex CLI: run \`codex mcp add ${SERVER_NAME} --url ${connectorUrl}\`, then \`codex mcp login ${SERVER_NAME}\`.
   - Cursor / VS Code / other JSON-config tools: add \`"${SERVER_NAME}": { "url": "${connectorUrl}" }\` under the "mcpServers" (or "servers") key of the MCP config file, then start the sign-in from the tool's MCP panel.
   - Claude Desktop / Claude.ai: Settings -> Connectors -> Add custom connector, paste the URL. If the tool only supports stdio servers, use \`npx mcp-remote ${connectorUrl}\`.
   If a flag is rejected, check the tool's \`mcp --help\` and adapt; do not guess a different server.
2. Tell me exactly what to click when the browser opens. I will sign in to Vitta and approve the access on the consent screen, where I can untick write access if I only want you to read.
3. Verify: call the \`analytics_summary\` tool and tell me my income and expenses for this month. If it fails, show me the error and stop.

How to use it afterwards:
- Call \`context_list\` first whenever you record or categorise transactions; it returns my accounts, categories, groups and product names in one call.
- Use \`transactions_list\` and the \`analytics_*\` tools to answer questions about my spending instead of asking me for numbers.
- Ask before any change that creates, edits or deletes something (transactions, accounts, budgets, groups, categories).
`;
}
