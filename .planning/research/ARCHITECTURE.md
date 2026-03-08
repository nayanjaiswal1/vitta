# Architecture Research

**Domain:** AI-Powered Finance Management Systems
**Researched:** 2026-03-08
**Confidence:** MEDIUM

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         Presentation Layer                               │
├─────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐   │
│  │  Web UI     │  │  Chat UI    │  │  Mobile UI  │  │  Dashboard  │   │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘   │
├─────────┴────────────────┴────────────────┴────────────────┴───────────┤
│                         API Gateway Layer                                │
├─────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │              REST/WebSocket API (NestJS)                        │   │
│  │    - Authentication (JWT, OAuth)  - Rate Limiting  - Validation  │   │
│  └────────────────────────────┬────────────────────────────────────┘   │
├───────────────────────────────┴────────────────────────────────────────┤
│                      Core Business Layer                                │
├─────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐   │
│  │ Transactions │ │   Accounts   │ │   Budgets    │ │  Investments │   │
│  │   Module     │ │    Module     │ │    Module     │ │    Module     │   │
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘   │
├─────────────────────────────────────────────────────────────────────────┤
│                      AI Services Layer                                  │
├─────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐   │
│  │   Chatbot   │ │ Categorizer  │ │   Insights   │ │  Extractor   │   │
│  │   Service   │ │   Service    │ │   Service    │ │   Service    │   │
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘   │
├─────────────────────────────────────────────────────────────────────────┤
│                    Integration Layer                                    │
├─────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐   │
│  │  Gmail API   │ │  OpenAI API  │ │  Bank APIs   │ │  IMAP/SMTP   │   │
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘   │
├─────────────────────────────────────────────────────────────────────────┤
│                       Data Layer                                        │
├─────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐   │
│  │ PostgreSQL   │ │    Redis     │ │   Vector DB  │ │    Queue     │   │
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component                  | Responsibility                                                                      | Typical Implementation                                  |
| -------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------- |
| **AI Chatbot Service**     | Natural language understanding, intent routing, tool execution, response generation | LLM (OpenAI GPT-4) + function calling + RAG pipeline    |
| **Transaction Extractor**  | Email polling, parsing, entity extraction, deduplication                            | Gmail API/IMAP + regex/AI parser + idempotency checks   |
| **Categorization Service** | Auto-categorization of transactions using ML                                        | Fine-tuned classifier or LLM with few-shot learning     |
| **Insights Engine**        | Financial analysis, anomaly detection, recommendations                              | Statistical models + LLM for natural language summaries |
| **Household Manager**      | Group management, membership, role assignment                                       | RBAC with household-scoped permissions                  |
| **Privacy Controller**     | Data visibility rules, sharing controls, access audits                              | Permission middleware + audit logging                   |

## Recommended Project Structure

```
backend/src/
├── modules/
│   ├── households/           # Household/group management
│   │   ├── households.controller.ts
│   │   ├── households.service.ts
│   │   ├── households.gateway.ts    # OwnershipGuard for household data
│   │   └── dto/
│   ├── chat/                # AI chatbot module
│   │   ├── chat.controller.ts
│   │   ├── chat.service.ts
│   │   ├── chatbot/         # LLM orchestration
│   │   ├── tools/           # Function definitions for AI
│   │   └── context/        # RAG context management
│   ├── transactions/
│   │   ├── transactions.service.ts   # Transaction logic
│   │   └── extraction/      # Email extraction logic
│   │       ├── email-connector.service.ts
│   │       ├── parser/
│   │       └── dedupe.service.ts
│   ├── ai/
│   │   ├── ai.service.ts   # Shared AI capabilities
│   │   ├── categorizer/
│   │   └── insights/
│   └── auth/
│       ├── guards/
│       │   ├── household.guard.ts   # Household-level permissions
│       │   └── privacy.guard.ts     # Data visibility checks
│       └── decorators/
│           └── household.decorator.ts
├── common/
│   ├── ai/                 # Shared AI utilities
│   │   ├── llm.client.ts
│   │   ├── rag.pipeline.ts
│   │   └── function-calling.ts
│   └── privacy/            # Privacy control utilities
└── database/
    └── entities/
        ├── household.entity.ts
        ├── household-member.entity.ts
        └── extraction-log.entity.ts

frontend/src/
├── features/
│   ├── households/
│   │   ├── pages/
│   │   ├── components/
│   │   └── hooks/
│   ├── chat/
│   │   ├── pages/ChatPage.tsx
│   │   ├── components/ChatMessage.tsx
│   │   ├── components/ChatInput.tsx
│   │   └── hooks/useChat.ts
│   └── settings/
│       ├── privacy/
│       └── permissions/
├── components/
│   ├── HouseholdSelector/
│   └── PrivacyBadge/
└── stores/
    └── householdStore.ts
```

### Structure Rationale

- **households module:** Self-contained household management with membership and permissions
- **chat module:** Isolated chatbot logic with tool definitions and RAG pipeline
- **transactions/extraction:** Email parsing logic separated for testability and reusability
- **common/ai:** Shared LLM utilities to avoid duplication across services
- **guards at auth module:** Reusable guards for household-level and privacy-level access control

## Architectural Patterns

### Pattern 1: AI Agent with Tool Calling

**What:** LLM that can invoke defined functions to complete user requests
**When:** Building conversational interfaces that need to fetch/update data
**Trade-offs:** Requires careful tool definition + error handling for tool failures

**Example:**

```typescript
// Backend - Define available tools
const TRANSACTION_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'get_transactions',
      description: 'Get transactions for a date range',
      parameters: {
        type: 'object',
        properties: {
          startDate: { type: 'string' },
          endDate: { type: 'string' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_transaction',
      description: 'Create a new transaction',
      parameters: {
        type: 'object',
        properties: {
          amount: { type: 'number' },
          description: { type: 'string' },
          category: { type: 'string' },
        },
      },
    },
  },
];

// Service - Execute tool calls
async function executeToolCall(toolCall: ToolCall): Promise<any> {
  switch (toolCall.function.name) {
    case 'get_transactions':
      return this.transactionsService.findByDateRange(
        parseDate(toolCall.function.arguments.startDate),
        parseDate(toolCall.function.arguments.endDate),
      );
    case 'create_transaction':
      return this.transactionsService.create(toolCall.function.arguments);
  }
}
```

### Pattern 2: RAG Pipeline for Financial Context

**What:** Retrieve relevant financial data before passing to LLM for context-aware responses
**When:** Chatbot needs to answer questions about user's specific finances
**Trade-offs:** Vector search adds latency; must manage embedding costs

**Example:**

```typescript
// Context retrieval before LLM call
async function buildContext(userId: string, query: string) {
  const embedding = await this.embeddingService.createEmbedding(query);

  const relevantTransactions = await this.vectorStore.search({
    embedding,
    filter: { userId },
    topK: 10,
  });

  const accountSummary = await this.accountsService.getSummary(userId);
  const budgetStatus = await this.budgetsService.getStatus(userId);

  return {
    recentTransactions: relevantTransactions,
    accountSummary,
    budgetStatus,
    currentDate: new Date(),
  };
}
```

### Pattern 3: Email Transaction Extraction with Idempotency

**What:** Poll emails, extract transactions, prevent duplicates using idempotency keys
**When:** Building email-based transaction import
**Trade-offs:** Must handle email parsing failures gracefully; need retry logic

**Example:**

```typescript
// Extraction with deduplication
async function extractTransactions(email: GmailMessage) {
  const parsed = this.parser.extract(email);

  // Create idempotency key from email ID + transaction hash
  const idempotencyKey = this.generateKey(email.id, parsed);

  const existing = await this.extractionLog.findOne({ idempotencyKey });
  if (existing) {
    return { status: 'duplicate', existingTransactionId: existing.transactionId };
  }

  const transaction = await this.transactionsService.create({
    ...parsed,
    source: 'email',
    sourceId: email.id,
  });

  await this.extractionLog.create({
    idempotencyKey,
    transactionId: transaction.id,
    emailId: email.id,
  });

  return { status: 'created', transaction };
}
```

### Pattern 4: Household-Scoped RBAC

**What:** Role-based access control where permissions are scoped to household
**When:** Multi-user household with shared and private data
**Trade-offs:** More complex than user-level RBAC; need careful permission inheritance

**Example:**

```typescript
// Household member roles
enum HouseholdRole {
  OWNER = 'owner', // Full control, can delete household
  ADMIN = 'admin', // Manage members, all data access
  MEMBER = 'member', // Standard access based on privacy settings
  VIEWER = 'viewer', // Read-only access
}

// Privacy levels for data
enum PrivacyLevel {
  PRIVATE = 'private', // Only visible to creator
  HOUSEHOLD = 'household', // Visible to all household members
  SHARED = 'shared', // Explicitly shared with specific users
}

// Guard - Check household access
@Injectable()
export class HouseholdGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const householdId = request.params.householdId || request.body.householdId;

    const membership = await this.householdService.getMembership(user.id, householdId);

    if (!membership) {
      throw new ForbiddenException('Not a household member');
    }

    request.householdMember = membership;
    return true;
  }
}
```

## Data Flow

### Request Flow: AI Chat Query

```
[User Message]
    ↓
[Chat Controller] → [Auth Guard] → [Validation Pipe]
    ↓
[Chat Service]
    ├─→ [Intent Classifier] (LLM or rule-based)
    ├─→ [RAG Pipeline] (fetch relevant context)
    └─→ [Tool Selector] (choose function to call)
         ↓
    [Tool Executor] → [Transactions/Accounts/Budgets Services]
         ↓
    [LLM Response Generator] (combine context + tool results)
         ↓
[Transform Interceptor] → [Response to Client]
```

### Request Flow: Email Transaction Extraction

```
[Scheduled Job / Manual Trigger]
    ↓
[Email Connector Service]
    ├─→ [Gmail API / IMAP] → Fetch new emails
    └─→ [Filter] → Bank notification patterns
         ↓
[Parser Service]
    ├─→ [Extract] → Amount, date, description, merchant
    └─→ [Classify] → Category using AI
         ↓
[Deduplication Service]
    ├─→ [Idempotency Check] → Skip duplicates
    └─→ [Fuzzy Match] → Link to existing transactions
         ↓
[Transaction Service] → Create/Update in DB
    ↓
[Notification Service] → Notify user of new transactions
```

### Request Flow: Household Data Access

```
[API Request with householdId]
    ↓
[Auth Guard] → Verify JWT
    ↓
[Household Guard] → Verify membership
    ↓
[Privacy Guard] → Check data visibility
    ├─→ [PRIVATE data] → Verify creator = requester
    ├─→ [HOUSEHOLD data] → Verify membership role
    └─→ [SHARED data] → Verify explicit share
    ↓
[Service] → Return filtered data
```

## Scaling Considerations

| Scale         | Architecture Adjustments                                                                |
| ------------- | --------------------------------------------------------------------------------------- |
| 0-1k users    | Single NestJS instance, PostgreSQL, basic caching is sufficient                         |
| 1k-100k users | Add Redis for session/caching, consider read replicas for DB, queue email extraction    |
| 100k+ users   | Microservices split (AI service separate), vector DB for RAG, multiple email processors |

### Scaling Priorities

1. **First bottleneck: Chatbot latency**
   - Cache frequent queries, pre-compute embeddings for common patterns
   - Use streaming responses for perceived speed

2. **Second bottleneck: Email extraction**
   - Queue-based processing with Bull/BullMQ
   - Batch processing for multiple emails

3. **Third bottleneck: Database write throughput**
   - Read replicas for queries
   - Consider event sourcing for audit trail

## Anti-Patterns

### Anti-Pattern 1: LLM as Database Query Builder

**What people do:** Let LLM directly construct SQL queries from user natural language
**Why it's wrong:** SQL injection risk, unpredictable queries, poor performance
**Do this instead:** Use function calling with predefined, safe query functions

### Anti-Pattern 2: Storing All Email Data

**What people do:** Store full email content in database for chatbot context
**Why it's wrong:** Privacy violations, storage costs, compliance issues (PII)
**Do this instead:** Extract only needed fields, use embeddings for search, delete originals

### Anti-Pattern 3: Flat Household Permissions

**What people do:** Single role per user across entire household
**Why it's wrong:** Can't support mixed scenarios (spouse + kids + grandparents)
**Do this instead:** Per-resource privacy levels + role-based household membership

### Anti-Pattern 4: Blocking LLM Responses

**What people do:** Wait for full LLM response before showing anything to user
**Why it's wrong:** Chat feels slow; users abandon conversations
**Do this instead:** Stream tokens, show tool execution progress, use optimistic UI

## Integration Points

### External Services

| Service                  | Integration Pattern       | Notes                                         |
| ------------------------ | ------------------------- | --------------------------------------------- |
| OpenAI API               | SDK with retry + fallback | Use function calling, streaming for chat      |
| Gmail API                | OAuth2 + webhooks         | Requires user consent, rate limits apply      |
| IMAP                     | Email polling             | Less reliable than Gmail API, harder to parse |
| Bank Aggregators (Plaid) | OAuth + webhooks          | Alternative to email extraction               |

### Internal Boundaries

| Boundary                        | Communication       | Notes                                      |
| ------------------------------- | ------------------- | ------------------------------------------ |
| Chat ↔ Transactions             | Direct service call | No need for event-based for simple queries |
| Email Extraction → Transactions | Queue (BullMQ)      | Async processing, retry on failure         |
| AI Services ↔ Database          | Direct              | Use read replicas for heavy queries        |
| Household Service ↔ All         | Guards + decorators | Enforcement point, not data flow           |

## Sources

- [Agentic AI in Financial Services](https://www.agilesoftlabs.com/blog/2025/11/ai-agents-in-finance-use-cases) - HIGH confidence
- [Building Agentic AI Systems for Financial Services](https://medium.com/@bijit211987/building-agentic-ai-systems-for-financial-services-4b15e84ad62d) - MEDIUM confidence
- [Finance Agent Example - OPEA](https://opea-project.github.io/latest/GenAIExamples/FinanceAgent/README.html) - HIGH confidence
- [Gmail API Documentation](https://developers.google.com/gmail/api) - HIGH confidence
- [LLM Application Architecture Patterns](https://reintech.io/blog/llm-application-architecture-patterns-enterprise-systems) - MEDIUM confidence
- [Collaborative Household Financial Planning](https://www.knowyourdosh.com/blog/collaborative-household-financial-planning-tools) - LOW confidence

---

_Architecture research for: AI-Powered Finance Management System_
_Researched: 2026-03-08_
