# Project Research Summary

**Project:** AI-Based Finance Management System (FMS)
**Domain:** Personal/Household Finance Management with AI
**Researched:** 2026-03-08
**Confidence:** MEDIUM-HIGH

## Executive Summary

This project is an AI-powered personal finance management system that helps users track transactions, manage budgets, and query their financial data through natural language. The research establishes a clear path: use Vercel AI SDK with LangGraph for agent orchestration, prioritize a secure AI chatbot as the core differentiator, and build email transaction extraction as a secondary feature. The critical insight from pitfalls research is that AI in finance requires strict guardrails against hallucinations and security vulnerabilities—these must be designed into Phase 1, not added later. The existing codebase has solid foundations (transaction tracking, budgets, groups) but requires data quality validation before building AI features on top. Household features (allowances, privacy controls) should come after core AI capabilities are validated.

## Key Findings

### Recommended Stack

**Core AI/LLM Integration:**

- **ai (Vercel AI SDK) ^6.0.0** — Unified LLM API with streaming, provider-agnostic (switch OpenAI/Anthropic with one line change). Industry standard with 2M+ weekly downloads.
- **@langchain/langgraph ^1.0.0** — Agent orchestration for stateful workflows. Used by Replit, Uber, LinkedIn, GitLab. Best for complex agent behaviors like the finance chatbot.
- **@langchain/core ^0.3.0** — Chains, tools, prompts, memory. Composable with LangGraph, integrates with 100+ document loaders.
- **openai ^4.28.0** — Continue using for GPT-4/5 calls (already installed).

**Email/Transaction Extraction:**

- **googleapis/gmail ^166.0.0** — Gmail API for email access (already installed with OAuth2).
- **imap ^0.8.19** — IMAP fallback for non-Gmail (already installed).
- **mailparser ^3.6.9** — Email body parsing (already installed).
- **cheerio ^1.1.2** — HTML parsing for email bodies (already installed).

**Chat/Natural Language Interface:**

- **socket.io ^4.8.1** — Real-time bidirectional communication (already installed).
- **ai useChat hooks** — Built-in streaming support, handles message history and loading states.

**Supporting Libraries (already installed):**

- @nestjs/bull (queue management), date-fns (date handling), zod (validation), class-validator (DTO validation).

### Expected Features

**Must have (table stakes):**

- Transaction tracking with AI auto-categorization — core value prop
- Budget creation and tracking — users expect this
- Multi-user/household access — couples and families need shared views
- Real-time balance updates — WebSocket already implemented
- Basic reporting — dashboards already exist
- Bill tracking and reminders — needs completion

**Should have (competitive differentiators):**

- **AI Chatbot with natural language queries** — Ask "how much did I spend on groceries last month?" — core differentiator vs Monarch Money, YNAB, Empower
- **Email/Gmail transaction extraction** — Forward bank emails → auto-extract transactions. None of the major competitors offer this.
- **Household allowance tracking** — Parents set allowances for kids with parental controls

**Defer (v2+):**

- Predictive cash flow forecasting — requires significant historical data
- Smart bill negotiation — partnership required, legal complexity
- Goal-based AI coaching — behavioral finance
- Cryptocurrency tracking — per PROJECT.md deferral

### Architecture Approach

The recommended architecture follows a layered approach: Presentation (Web UI, Chat UI, Dashboard) → API Gateway (NestJS with auth, rate limiting) → Core Business (Transactions, Accounts, Budgets, Investments modules) → AI Services (Chatbot, Categorizer, Insights, Extractor) → Integration Layer (Gmail, OpenAI, Bank APIs) → Data Layer (PostgreSQL, Redis, Vector DB, Queue).

**Major components:**

1. **AI Chatbot Service** — Natural language understanding, intent routing, tool execution, response generation. Uses LLM with function calling + RAG pipeline.
2. **Transaction Extractor** — Email polling, parsing, entity extraction with idempotency checks to prevent duplicates.
3. **Categorization Service** — Auto-categorization using LLM with few-shot learning.
4. **Household Manager** — Group management, membership, role assignment with RBAC.
5. **Privacy Controller** — Data visibility rules, sharing controls, access audits.

### Critical Pitfalls

1. **AI Chatbot Hallucinating Financial Advice** — LLMs generate plausible but incorrect financial advice (30-50% hallucination rate in finance). Must implement strict response validation, RAG with verified data, mandatory disclaimers, and safe response whitelists.

2. **AI Chatbot Security Vulnerabilities** — All 24 AI banking chatbots tested were exploitable. Must implement input sanitization, output filtering for PII, least-privilege access, rate limiting, and conversation context boundaries.

3. **Email Transaction Extraction Silent Failures** — Existing codebase has 9+ null returns in email classification with no user feedback. Must add explicit error types, failed emails dashboard, partial extraction, and user notifications.

4. **OCR Character Confusion** — OCR misreads similar characters (zero vs O, one vs l) causing $50,000 to become $SO,000. Must implement post-processing validation, context-aware correction, and human-in-the-loop for high-value transactions.

5. **Household Privacy Controls Too Coarse** — Current implementation lacks permission matrix for real families. Must design User × Resource × Action × Visibility Level permission matrix.

6. **Automating on Dirty Data** — CONCERNS.md documents Type Safety Issues (widespread `as any`) and N+1 Query Issues. Building AI on poor data amplifies errors. Must audit data quality, add confidence thresholds, and implement correction feedback loops.

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: AI Chatbot Core

**Rationale:** The chatbot is the primary differentiator and depends on data quality. Must build validation and security from the start, not as an afterthought.
**Delivers:** Functional AI chatbot with function calling (query transactions, budgets, accounts), RAG pipeline for context, security guardrails, and validation layer.
**Addresses:** AI Chatbot (basic queries) from FEATURES.md, all security-related pitfalls
**Avoids:** AI hallucinations, security vulnerabilities, automating on dirty data
**Research flag:** Needs security audit/penetration testing before launch

### Phase 2: Email Integration

**Rationale:** Email extraction adds significant value but has complex failure modes. Build error visibility alongside extraction.
**Delivers:** Gmail API integration, transaction extraction from emails, failed extraction dashboard, manual override UI
**Addresses:** Email transaction extraction, subscription detection (pattern recognition)
**Avoids:** Silent email failures, OCR character errors
**Research flag:** Needs testing with 100+ real email formats

### Phase 3: Household Features

**Rationale:** Household features require the privacy infrastructure to be solid first. Don't build allowances without proper permission controls.
**Delivers:** Household allowance tracking, granular privacy controls, permission matrix, age-appropriate dashboards
**Addresses:** Household allowance tracking, privacy controls
**Avoids:** Coarse privacy controls, allowance UX creating family conflict
**Research flag:** Needs family user research before designing allowance UX

### Phase Ordering Rationale

- Phase 1 first because: AI chatbot is the core differentiator, security must be designed in from start, data quality must be validated before building on it
- Phase 2 second because: Email extraction depends on transaction tracking (already exists), error handling patterns established in Phase 1
- Phase 3 third because: Privacy controls must exist before allowances (parents need to hide transactions from children)

### Research Flags

Phases likely needing deeper research during planning:

- **Phase 1:** Security penetration testing methodology for AI chatbots, hallucination rate measurement
- **Phase 2:** Email format testing across major banks, parser robustness

Phases with standard patterns (skip research-phase):

- **Phase 3:** Household RBAC patterns are well-established, use documented NestJS patterns

## Confidence Assessment

| Area         | Confidence  | Notes                                                                                                     |
| ------------ | ----------- | --------------------------------------------------------------------------------------------------------- |
| Stack        | HIGH        | All recommended packages have >1M weekly downloads, active maintenance, most already installed in project |
| Features     | MEDIUM-HIGH | Clear MVP definition, competitive analysis strong, some v2 features need market validation                |
| Architecture | MEDIUM      | Standard patterns documented, but specific implementation patterns for finance AI need validation         |
| Pitfalls     | HIGH        | Based on recent research (2025-2026), documented real-world failures, matches codebase concerns           |

**Overall confidence:** MEDIUM-HIGH

### Gaps to Address

- **Data quality audit:** Current codebase has documented Type Safety Issues. Need to measure categorization accuracy before building AI features.
- **Family user research:** Allowance UX assumptions need validation with actual families before Phase 3.
- **Security testing:** Need professional penetration testing for AI chatbot before Phase 1 launch.

## Sources

### Primary (HIGH confidence)

- Vercel AI SDK npm (v6.0.116, 2025-04-29) — Core AI SDK recommendations
- LangGraph.js Documentation — Agent orchestration patterns
- Gmail API Documentation — Email integration
- Trading Central: "The 7 top pitfalls of AI chatbots in the financial sector" (May 2025)
- Corporate Compliance Insights: "I Tested 24 AI Banking Chatbots" (January 2026)

### Secondary (MEDIUM confidence)

- LangGraph vs LlamaIndex comparison (2025-08-21) — Technology selection rationale
- PCMag: Best Personal Finance Apps 2026 — Feature landscape
- Project codebase: CONCERNS.md — Existing technical debt

### Tertiary (LOW confidence)

- Family finance app feature research — Allowance UX needs user validation

---

_Research completed: 2026-03-08_
_Ready for roadmap: yes_
