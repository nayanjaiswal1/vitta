# Roadmap: AI-Based Finance Management System

## Phases

- [ ] **Phase 1: AI Chatbot Core** - Natural language finance queries with data quality validation
- [ ] **Phase 2: Email Integration** - Gmail transaction extraction with error handling
- [ ] **Phase 3: Household Features** - Family/household management with privacy controls and allowances

## Phase Details

### Phase 1: AI Chatbot Core

**Goal**: Users can ask natural language questions about their finances and receive accurate, cited responses

**Depends on**: Nothing (first phase)

**Requirements**: CHAT-01, CHAT-02, CHAT-03, CHAT-04, CHAT-05, CHAT-06, DATA-01, DATA-02, DATA-03, DATA-04

**Success Criteria** (what must be TRUE):

1. User can type a question like "How much did I spend on groceries last month?" and receive a written answer with dollar amount
2. User can perform actions via chat such as "Add $50 groceries" and the transaction appears in their records
3. User can return to the chat after closing the browser and see their previous conversation history
4. AI responses that reference specific transactions include visible source references (e.g., "Based on your transaction on March 5, 2026...")
5. Chat responses stream word-by-word rather than appearing all at once
6. User can see a data quality dashboard showing what percentage of transactions are auto-categorized vs manually categorized
7. When user manually changes a category, future AI predictions for similar transactions improve

**Plans**: 3 plans

Plans:

- [x] 01-01-PLAN.md — Streaming chat interface with conversation persistence
- [x] 01-02-PLAN.md — Citation system and action parsing for chat
- [ ] 01-03-PLAN.md — Data quality dashboard with categorization metrics

---

### Phase 2: Email Integration

**Goal**: Users can connect Gmail and automatically extract transactions from bank emails

**Depends on**: Phase 1

**Requirements**: EMAI-01, EMAI-02, EMAI-03, EMAI-04, EMAI-05, EMAI-06

**Success Criteria** (what must be TRUE):

1. User can click "Connect Gmail" and complete OAuth flow without leaving the app
2. After connecting, user receives notification when transactions are imported from their emails
3. If email extraction fails (unreadable format), user sees clear error message in their dashboard
4. When duplicate transaction detected (same amount, date, description), system skips it and notes it in import log
5. User can go to settings and specify which email senders to monitor (e.g., "chase.com", "amex.com")

**Plans**: TBD

---

### Phase 3: Household Features

**Goal**: Families can share finances with granular privacy controls and allowance tracking

**Depends on**: Phase 2

**Requirements**: HOUS-01, HOUS-02, HOUS-03, HOUS-04, HOUS-05, HOUS-06

**Success Criteria** (what must be TRUE):

1. User can create a household and invite other users by email to join
2. Household owner can assign other members roles: admin, member, or viewer with different permissions
3. User can mark each transaction as private (only them), household (all members), or shared (specific members)
4. Household admin can set monthly allowance amount for each member (e.g., $200 for teenager)
5. Parent can view a dashboard showing each child's spending against their allowance limit
6. System sends alert when member has spent 80% or more of their allowance

**Plans**: TBD

---

## Coverage

| Phase                  | Requirements                                                                             | Status      |
| ---------------------- | ---------------------------------------------------------------------------------------- | ----------- |
| 1 - AI Chatbot Core    | CHAT-01, CHAT-02, CHAT-03, CHAT-04, CHAT-05, CHAT-06, DATA-01, DATA-02, DATA-03, DATA-04 | In Progress |
| 2 - Email Integration  | EMAI-01, EMAI-02, EMAI-03, EMAI-04, EMAI-05, EMAI-06                                     | Not started |
| 3 - Household Features | HOUS-01, HOUS-02, HOUS-03, HOUS-04, HOUS-05, HOUS-06                                     | Not started |

**Total**: 22/22 requirements mapped ✓

---

## Progress

| Phase                 | Plans Complete | Status      | Completed  |
| --------------------- | -------------- | ----------- | ---------- |
| 1. AI Chatbot Core    | 1/3            | In Progress | 2026-03-10 |
| 2. Email Integration  | 0/3            | Not started | -          |
| 3. Household Features | 0/3            | Not started | -          |

---

_Last updated: 2026-03-09_
