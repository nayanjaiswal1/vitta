# Phase 1: AI Chatbot Core - Research

**Researched:** 2026-03-10
**Domain:** AI-powered financial chatbot with natural language processing
**Confidence:** HIGH

## Summary

Phase 1 requires implementing an AI chatbot that lets users ask natural language questions about their finances and perform actions via chat. The project has significant existing infrastructure: OpenAI integration, chat module with NLP parsing, intent classification, entity linking, and conversation persistence entities. However, critical gaps remain: streaming responses, citation/referencing system for hallucination prevention, data quality dashboard, and categorization accuracy metrics.

**Primary recommendation:** Build on existing chat service foundation. Add streaming via SSE, implement RAG-style citation system, create data quality dashboard, and integrate categorization feedback loop. Use OpenAI's official `openai` npm package (v6.x) for streaming - it's already the project dependency.

## User Constraints (from CONTEXT.md)

### Locked Decisions

No specific decisions captured - user opted to skip discussion. Standard approaches apply.

### Claude's Discretion

- Chat interface layout and visual design
- Streaming response implementation details
- Citation display format
- Command parsing approach
- Confirmation flows
- Data quality metrics and visualization
- Conversation history storage and retrieval

### Deferred Ideas (OUT OF SCOPE)

None — discussion skipped

---

## Phase Requirements

| ID      | Description                                                        | Research Support                                                                             |
| ------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| CHAT-01 | User can ask natural language questions about their finances       | OpenAI integration already exists; natural language query endpoint (`/ai/query`) implemented |
| CHAT-02 | Chatbot returns accurate transaction data with citations           | Needs citation system - research covers RAG-based citation approaches                        |
| CHAT-03 | User can perform actions via chat (add transaction, create budget) | Chat service already handles intents, NLP parsing, entity linking                            |
| CHAT-04 | Chat history persists across sessions                              | ChatConversation and ChatMessage entities exist; needs verification of persistence           |
| CHAT-05 | AI responses include source references to prevent hallucinations   | Needs implementation - research covers citation patterns                                     |
| CHAT-06 | Chat interface supports streaming responses                        | Needs implementation - research covers SSE streaming                                         |
| DATA-01 | System validates transaction data before import                    | Needs implementation - validation layer required                                             |
| DATA-02 | AI categorization achieves 85%+ accuracy threshold                 | Feedback system exists; needs accuracy tracking and threshold enforcement                    |
| DATA-03 | Manual category overrides improve future AI predictions            | Already implemented via `ai-categorization-feedback.service.ts`                              |
| DATA-04 | Data quality dashboard shows categorization confidence             | Needs implementation                                                                         |

---

## Standard Stack

### Core

| Library          | Version | Purpose                                  | Why Standard                             |
| ---------------- | ------- | ---------------------------------------- | ---------------------------------------- |
| `openai`         | ^6.0.0  | OpenAI API client with streaming support | Official SDK, already project dependency |
| `@nestjs/common` | ^10.x   | NestJS SSE for streaming responses       | Project framework                        |
| TypeScript       | 5.x     | Language                                 | Project language                         |

### Supporting

| Library     | Version  | Purpose                          | When to Use                    |
| ----------- | -------- | -------------------------------- | ------------------------------ |
| ` SSE`      | Built-in | Server-Sent Events for streaming | CHAT-06 streaming responses    |
| React Query | ^5.x     | Frontend state for streaming     | Consuming SSE endpoint         |
| Zod         | ^3.x     | Schema validation                | DATA-01 transaction validation |

### Alternatives Considered

| Instead of      | Could Use                    | Tradeoff                                                       |
| --------------- | ---------------------------- | -------------------------------------------------------------- |
| OpenAI SDK      | Anthropic SDK, Google Gemini | OpenAI already integrated; simpler to extend existing          |
| SSE             | WebSocket                    | SSE simpler for unidirectional streaming; sufficient for chat  |
| Custom citation | LangChain citations          | LangChain adds complexity; custom simpler for existing service |

**Installation:**

```bash
# Already in project
npm install openai zod

# For SSE (no additional install - built into Node.js)
```

---

## Architecture Patterns

### Recommended Project Structure

```
backend/src/modules/
├── chat/                    # Existing - handles message processing
│   ├── chat.service.ts      # Core chat logic
│   ├── chat.controller.ts   # REST endpoints
│   └── dto/                 # Data transfer objects
├── ai/                      # Existing - AI service integration
│   ├── ai.service.ts        # OpenAI wrapper
│   └── ai-categorization-feedback.service.ts  # Learning system
├── nlp/                     # Existing - NLP processing
│   ├── nlp-parser.service.ts
│   ├── intent-classifier.service.ts
│   └── entity-linker.service.ts
└── data-quality/            # NEW - Phase 1 addition
    ├── data-quality.module.ts
    ├── data-quality.service.ts
    └── data-quality.controller.ts
```

### Pattern 1: Streaming Response with SSE

**What:** Real-time AI response streaming using Server-Sent Events  
**When:** CHAT-06 - Implementing streaming chat responses

**Backend (NestJS):**

```typescript
// Source: OpenAI streaming documentation + NestJS SSE pattern
@Get('stream')
streamChat(@Res() res: Response) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const stream = await this.openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    stream: true,
  });

  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content;
    if (content) {
      res.write(`data: ${JSON.stringify({ content })}\n\n`);
    }
  }
  res.end();
}
```

**Frontend (React):**

```typescript
// Source: Standard EventSource pattern
const response = await fetch('/chat/stream', {
  method: 'POST',
  body: JSON.stringify({ message }),
});

const reader = response.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  const chunk = decoder.decode(value);
  // Parse SSE data and update UI
}
```

### Pattern 2: Citation-Aware Responses (RAG-style)

**What:** Grounding AI responses in actual transaction data with citations  
**When:** CHAT-02, CHAT-05 - Preventing hallucinations with sources

**Implementation approach:**

```typescript
// 1. Retrieve relevant transactions as context
const relevantTransactions = await this.transactionRepository.find({
  where: { userId },
  order: { date: 'DESC' },
  take: 50,
});

// 2. Format with citation anchors
const contextWithCitations = relevantTransactions
  .map((t, i) => `[${i + 1}] ${t.date}: ${t.description} - $${t.amount} (${t.category?.name})`)
  .join('\n');

// 3. Include in prompt with instructions
const prompt = `Based on this transaction data:
${contextWithCitations}

Question: ${userQuestion}

Instructions: Cite sources using [N] notation. Only use information from the provided data.`;
```

### Pattern 3: Data Quality Metrics

**What:** Tracking and displaying AI categorization confidence  
**When:** DATA-02, DATA-04 - Accuracy metrics and dashboard

```typescript
interface CategorizationMetrics {
  totalCategorized: number;
  highConfidenceCount: number; // >85%
  mediumConfidenceCount: number; // 60-85%
  lowConfidenceCount: number; // <60%
  accuracyRate: number; // Based on feedback corrections
  topCategories: { category: string; count: number; accuracy: number }[];
}
```

### Anti-Patterns to Avoid

- **Full RAG implementation:** Don't over-engineer. For financial data, simple query-based retrieval is sufficient - no need for vector embeddings or complex chunking
- **Streaming with WebSocket:** SSE is simpler for this use case; WebSocket adds unnecessary complexity
- **Client-side citation verification:** Verify sources server-side to prevent manipulation

---

## Don't Hand-Roll

| Problem                | Don't Build           | Use Instead               | Why                                              |
| ---------------------- | --------------------- | ------------------------- | ------------------------------------------------ |
| LLM API calls          | Custom HTTP client    | `openai` npm package      | Handles retries, timeouts, streaming natively    |
| Streaming protocol     | WebSocket             | SSE (Server-Sent Events)  | Simpler, automatic reconnection, works over HTTP |
| JSON schema validation | Manual validation     | Zod                       | Type-safe, composable schemas                    |
| Conversation storage   | Custom implementation | Existing TypeORM entities | Already defined and integrated                   |

**Key insight:** The project already has sophisticated NLP processing (intent classification, entity linking). Don't replace - extend it with citation and streaming capabilities.

---

## Common Pitfalls

### Pitfall 1: Streaming Response Buffering

**What goes wrong:** Backend accumulates full response before sending, defeating streaming purpose  
**Why it happens:** Not piping OpenAI stream directly to response; using `await` incorrectly  
**How to avoid:** Use `for await` loop with direct `res.write()` - don't buffer  
**Warning signs:** Response takes full AI processing time before first chunk arrives

### Pitfall 2: Citation Hallucination

**What goes wrong:** AI cites transaction numbers that don't exist or misattributes amounts  
**Why it happens:** Not constraining AI to only use provided data  
**How to avoid:** Explicit prompt instructions + verification step that checks cited IDs exist  
**Warning signs:** Users report "I don't have that transaction"

### Pitfall 3: Conversation Context Overflow

**What goes wrong:** Long conversations exceed context window, causing errors or truncated responses  
**Why it happens:** Sending entire conversation history with each request  
**How to avoid:** Implement sliding window - keep last N messages, summarize older ones  
**Warning signs:** `max_tokens` errors, incomplete responses on long conversations

### Pitfall 4: Categorization Accuracy Claims

**What goes wrong:** Claiming 85% accuracy without proper measurement  
**Why it happens:** Not tracking user corrections vs. AI predictions  
**How to avoid:** Use feedback service to track corrections; calculate accuracy = (correct - corrected) / total  
**Warning signs:** No way to verify accuracy claims

---

## Code Examples

### Streaming Chat Endpoint (Backend)

```typescript
// backend/src/modules/chat/chat.controller.ts
@Post('stream')
@HttpCode(200)
async streamChat(
  @CurrentUser('id') userId: string,
  @Body() dto: SendMessageDto,
  @Res() res: Response,
) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');

  try {
    const stream = await this.chatService.createStreamingResponse(userId, dto);

    for await (const chunk of stream) {
      if (chunk.content) {
        res.write(`data: ${JSON.stringify({ content: chunk.content })}\n\n`);
      }
      if (chunk.done) {
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      }
    }
  } catch (error) {
    res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
  }

  res.end();
}
```

### Streaming Consumer (Frontend)

```typescript
// frontend/src/features/chat/hooks/useStreamingChat.ts
export function useStreamingChat() {
  const sendMessage = async (message: string, conversationId?: string) => {
    const response = await fetch('/chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, conversationId }),
    });

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    return {
      async *[Symbol.asyncIterator]() {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              yield JSON.parse(line.slice(6));
            }
          }
        }
      },
    };
  };

  return { sendMessage };
}
```

### Citation System

```typescript
// backend/src/modules/chat/utils/citation-builder.ts
export class CitationBuilder {
  private sources: Transaction[] = [];

  addSource(transaction: Transaction): number {
    this.sources.push(transaction);
    return this.sources.length;
  }

  formatContext(): string {
    return this.sources
      .map(
        (t, i) =>
          `[${i + 1}] ${t.date} | ${t.description} | $${t.amount} | ${t.category?.name || 'Uncategorized'}`,
      )
      .join('\n');
  }

  getCitations(): { id: number; transactionId: string }[] {
    return this.sources.map((t, i) => ({
      id: i + 1,
      transactionId: t.id,
    }));
  }
}
```

---

## State of the Art

| Old Approach              | Current Approach          | When Changed | Impact                                       |
| ------------------------- | ------------------------- | ------------ | -------------------------------------------- |
| REST polling              | SSE streaming             | 2023+        | Real-time response without polling overhead  |
| Simple prompts            | RAG with citations        | 2024+        | Reduced hallucinations, verifiable answers   |
| Rule-based categorization | LLM with feedback loop    | 2024+        | Continuous improvement from user corrections |
| Fixed accuracy claims     | Measured accuracy metrics | 2025+        | Data-driven quality assurance                |

**Deprecated/outdated:**

- `gpt-3.5-turbo` - Being phased out; use `gpt-4o-mini` for cost efficiency
- Client-side only chat - No persistence; violates CHAT-04 requirement

---

## Open Questions

1. **Streaming transport selection**
   - What we know: SSE is simpler, WebSocket more robust
   - What's unclear: If bidirectional needed later (not for current requirements)
   - Recommendation: Start with SSE; can upgrade if needed

2. **Citation verification approach**
   - What we know: Must verify AI didn't hallucinate citations
   - What's unclear: Full verification vs. spot-check tradeoffs
   - Recommendation: Verify all cited transaction IDs exist in user's data

3. **Accuracy measurement methodology**
   - What we know: Feedback service tracks corrections
   - What's unclear: Rolling window vs. cumulative calculation
   - Recommendation: Rolling 30-day window for "current accuracy"

---

## Sources

### Primary (HIGH confidence)

- [OpenAI Node.js SDK](https://github.com/openai/openai-node) - Official library with streaming support
- [OpenAI Streaming Guide](https://platform.openai.com/docs/guides/streaming) - Official streaming documentation
- [NestJS SSE Documentation](https://docs.nestjs.com/) - Framework streaming patterns
- Project existing code: `backend/src/modules/chat/chat.service.ts`, `backend/src/modules/ai/ai.service.ts`

### Secondary (MEDIUM confidence)

- [RAG Citations Best Practices](https://python.langchain.com/docs/how_to/qa_citations) - LangChain citation patterns
- [TensorLake Citation RAG](https://www.tensorlake.ai/blog/rag-citations) - Fine-grained citation approaches

### Tertiary (LOW confidence)

- [ChatFin NLP Finance](https://chatfin.ai/blog/financial-data-extraction-with-nlp-the-future-of-accounting-automation/) - Domain-specific patterns (verify in production)

---

## Metadata

**Confidence breakdown:**

- Standard stack: HIGH - OpenAI SDK already project dependency, SSE built into Node.js
- Architecture: HIGH - Existing chat service provides solid foundation
- Pitfalls: MEDIUM - Streaming pitfalls documented from production experience; citation hallucination patterns known from RAG literature

**Research date:** 2026-03-10
**Valid until:** 2026-04-10 (30 days - LLM API patterns relatively stable)
