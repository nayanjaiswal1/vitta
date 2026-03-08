# Stack Research

**Domain:** AI-Powered Finance Management Features
**Researched:** 2026-03-08
**Confidence:** HIGH

## Recommended Stack

### Core AI/LLM Integration

| Technology           | Version | Purpose                                       | Why Recommended                                                                                                                                                                             |
| -------------------- | ------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ai (Vercel AI SDK)   | ^6.0.0  | Unified LLM API, streaming, chat UI hooks     | Industry standard (2M+ weekly downloads). Provider-agnostic - switch OpenAI/Anthropic/Google with one line change. Built-in streaming support for real-time chat. TypeScript-native.        |
| @ai-sdk/react        | ^3.0.0  | React hooks for chat (useChat, useCompletion) | Official React bindings. Works with existing Socket.io setup. Composable UI primitives via AI Elements.                                                                                     |
| @langchain/langgraph | ^1.0.0  | Agent orchestration, stateful workflows       | Used by Replit, Uber, LinkedIn, GitLab. Low-level control vs LangChain's high-level abstractions. Cycles, memory, and human-in-the-loop support. Best-in-class for complex agent workflows. |
| @langchain/core      | ^0.3.0  | Chains, tools, prompts, memory                | Composable with LangGraph. Integrates with 100+ document loaders. Mature ecosystem (LangChain has 150k+ stars).                                                                             |
| openai               | ^4.28.0 | OpenAI API client                             | Already installed. Continue using for GPT-4/5 calls.                                                                                                                                        |

**Confidence:** HIGH - All packages have >1M weekly downloads, active maintenance, and extensive production use.

### Email/Transaction Extraction

| Technology       | Version  | Purpose                       | Why Recommended                                                                                              |
| ---------------- | -------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------ |
| googleapis/gmail | ^166.0.0 | Gmail API for email access    | Already installed. OAuth2 integration already exists. Supports IMAP-style access with full API capabilities. |
| imap             | ^0.8.19  | IMAP fallback for non-Gmail   | Already installed. Use for Outlook/Yahoo when Gmail not available.                                           |
| mailparser       | ^3.6.9   | Email body parsing            | Already installed. Parses HTML/plain text, attachments, headers.                                             |
| cheerio          | ^1.1.2   | HTML parsing for email bodies | Already installed. Extract transaction data from HTML emails.                                                |

**Confidence:** HIGH - All packages already in use. Gmail API is the standard for financial transaction extraction.

### Chat/Natural Language Interface

| Technology   | Version | Purpose                               | Why Recommended                                                                                                                          |
| ------------ | ------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| socket.io    | ^4.8.1  | Real-time bidirectional communication | Already installed. Works with AI SDK's streaming. Existing infrastructure supports it.                                                   |
| ai (useChat) | ^6.0.0  | Chat state management with streaming  | Built-in streaming support. Handles message history, input state, loading states. Seamless integration with backend streaming endpoints. |
| AI Elements  | latest  | Prebuilt React chat components        | Built on Radix UI (already using). shadcn/ui-compatible. Reasoning panels, message threads, response actions.                            |

**Confidence:** HIGH - Socket.io already installed and operational. AI SDK is the clear market leader.

### Notifications

| Technology            | Version | Purpose                            | Why Recommended                                                       |
| --------------------- | ------- | ---------------------------------- | --------------------------------------------------------------------- |
| nodemailer            | ^6.9.9  | Email sending                      | Already installed. Mature, well-documented.                           |
| @nestjs/event-emitter | ^3.0.1  | Event-driven notification dispatch | Already installed. Decouple notification triggers from sending logic. |
| onesignal             | latest  | Push notifications                 | Best cross-platform push service. REST API + SDKs. Good free tier.    |
| @nestjs/schedule      | ^4.0.1  | Cron jobs for bill reminders       | Already installed. Built-in cron support for scheduled alerts.        |
| twilio                | ^5.4.3  | SMS notifications                  | Already installed. Reliable SMS delivery.                             |

**Confidence:** MEDIUM - OneSignal is recommended but not yet in project. Rest already installed.

### Supporting Libraries

| Library         | Version  | Purpose                         | When to Use                                                    |
| --------------- | -------- | ------------------------------- | -------------------------------------------------------------- |
| @nestjs/bull    | ^10.1.1  | Queue management (Redis-backed) | Background email processing, transaction sync jobs             |
| date-fns        | ^3.3.1   | Date handling                   | Already installed. Use for recurring payment calculations      |
| zod             | ^3.25.76 | Schema validation               | Already installed. LLM response parsing, tool input validation |
| class-validator | ^0.14.1  | DTO validation                  | Already installed. API request validation                      |

**Confidence:** HIGH - All packages already installed.

## Installation

```bash
# Backend - AI and Agent Features
cd backend
npm install ai @langchain/langgraph @langchain/core @langchain/anthropic @langchain/openai

# Frontend - Chat UI
cd frontend
npm install ai @ai-sdk/react

# Optional: Push notifications
npm install onesignal
```

## Alternatives Considered

| Recommended   | Alternative  | When to Use Alternative                                      |
| ------------- | ------------ | ------------------------------------------------------------ |
| Vercel AI SDK | LangChain.js | When you need high-level abstractions over low-level control |
| LangGraph     | LlamaIndex   | When RAG/data indexing is primary (not agents)               |
| LangGraph     | AutoGen      | When multi-agent collaboration is the core use case          |
| Vercel AI SDK | Ollama       | When running local/offline models is required                |
| Gmail API     | OAuth + IMAP | Only when Gmail API quota limits are reached                 |

### LangGraph vs LlamaIndex

**Use LangGraph** when:

- Building agents that reason, use tools, and maintain state
- Need cycles and conditional branching in workflows
- Want human-in-the-loop intervention capabilities
- Require long-term memory across conversations

**Use LlamaIndex** when:

- Primary need is RAG (retrieval-augmented generation)
- Building knowledge bases over documents
- Need sophisticated indexing and query pipelines

**For this project:** LangGraph is recommended because the core use case is an AI chatbot that queries financial data, executes transactions, and maintains conversation context - all agent-like behaviors.

## What NOT to Use

| Avoid                           | Why                                          | Use Instead                          |
| ------------------------------- | -------------------------------------------- | ------------------------------------ |
| conversational-node             | Abandoned since 2023                         | Vercel AI SDK                        |
| Microsoft Bot Framework         | Overkill for finance chatbot. Complex setup. | Vercel AI SDK + Socket.io            |
| Dialogflow                      | Google-managed, expensive at scale.          | Custom chatbot with AI SDK           |
| IBM Watson                      | Legacy. Poor TypeScript support.             | Vercel AI SDK                        |
| webhook-based email parsing     | Unreliable, no OAuth security                | Gmail API with OAuth2                |
| Firebase Cloud Messaging        | Less reliable than OneSignal for web push    | OneSignal                            |
| pub/sub alone for notifications | No persistence, no mobile push               | Event emitter + notification service |

## Stack Patterns by Variant

**If using Anthropic Claude as primary model:**

- Install `@ai-sdk/anthropic`
- Keep same chat interface, just change model string

**If running local LLMs (privacy-sensitive):**

- Use Ollama with AI SDK's ollama provider
- Slower inference, full data control

**If building multi-agent system:**

- Add LangGraph's multi-agent compositions
- Each agent can specialize (categorization, insights, transactions)

## Version Compatibility

| Package A                | Compatible With           | Notes                            |
| ------------------------ | ------------------------- | -------------------------------- |
| ai@6.x                   | @ai-sdk/react@3.x         | Major version alignment required |
| ai@6.x                   | Node.js 18+               | Runtime requirement              |
| @langchain/langgraph@1.x | @langchain/core@0.3.x     | Must use LangChain ecosystem     |
| NestJS 10.x              | @nestjs/event-emitter@3.x | Already in project               |
| Socket.io 4.x            | ai SDK streaming          | Compatible via custom adapter    |

## Sources

- [Vercel AI SDK npm](https://www.npmjs.com/package/ai) — v6.0.116, 2025-04-29
- [@langchain/langgraph npm](https://www.npmjs.com/package/@langchain/langgraph) — v1.2.1, 2025-05-13
- [LangGraph.js Documentation](https://langchain-ai.github.io/langgraphjs/) — Agent orchestration
- [Vercel AI SDK Documentation](https://sdk.vercel.ai/docs) — Chat UI integration
- [AI Elements Announcement](https://vercel.com/changelog/introducing-ai-elements) — 2025-08-06
- [Gmail API Documentation](https://developers.google.com/gmail/api) — Official Google docs
- [Building AI Agents with NestJS + LangGraph](https://medium.com/@kaushalsinh73/nestjs-for-ai-backends-a-developers-guide-c5c9bbb37b3a) — 2025-08-27
- [LangGraph vs LlamaIndex comparison](https://www.truefoundry.com/blog/llamaindex-vs-langgraph) — 2025-08-21
- [Best AI Agent Frameworks 2026](https://scopir.com/posts/best-ai-agent-frameworks-2026/) — 2026-02-25

---

_Stack research for: AI-powered finance management features_
_Researched: 2026-03-08_
