# AI-Based Finance Management System (FMS)

## What This Is

AI-powered Finance Management System helping users track accounts, transactions, budgets, and investments with intelligent automation. Supports multi-user households, group expenses, and provides AI-driven insights and natural language interfaces.

## Core Value

Help users take control of their finances through intelligent automation and real-time insights.

## Requirements

### Validated

- ✓ Account management (bank, wallet, cash, credit cards) — existing
- ✓ Transaction tracking with auto-balance updates — existing
- ✓ Hierarchical category system — existing
- ✓ Budget creation and tracking — existing
- ✓ Group expenses and shared finances — existing
- ✓ Lend/borrow tracking — existing
- ✓ Investment portfolio monitoring — existing
- ✓ JWT authentication with OAuth — existing
- ✓ Role-based access control — existing
- ✓ WebSocket real-time updates — existing
- ✓ AI transaction categorization — existing
- ✓ Document import (PDF, CSV, Excel) — existing
- ✓ Financial dashboards and insights — existing

### Active

- [ ] Complete AI chatbot with natural language queries
- [ ] Gmail/email transaction extraction
- [ ] Payment reminders and bill alerts
- [ ] Family/household allowance tracking
- [ ] Privacy controls for shared data
- [ ] Audit logging improvements

### Out of Scope

- Mobile app (web-first approach)
- Cryptocurrency tracking (defer to v2)
- Multi-currency advanced features (single currency for v1)
- Real-time stock market data (delayed prices only)

## Context

**Technology Stack:**

- Backend: NestJS with TypeORM, PostgreSQL, Redis
- Frontend: React + Vite + TypeScript
- Auth: JWT, OAuth (Google/GitHub), 2FA
- Real-time: Socket.IO
- AI: OpenAI integration for categorization and chat

**Existing Modules (40+):**
accounts, auth, ai, analytics, budgets, categories, chat, document-processing, export, groups, households, insights, investments, lend-borrow, notifications, oauth, shared-expenses, transactions, users, and more.

**Current State:**

- Core financial features implemented
- AI features partially complete
- Frontend in active development
- Some modules need bug fixes and polish

## Constraints

- **Timeline**: No fixed deadline — continuous improvement
- **Tech Stack**: NestJS + React required, maintain existing patterns
- **Database**: PostgreSQL with TypeORM
- **Security**: JWT + OAuth + 2FA for authentication

## Key Decisions

| Decision               | Rationale                        | Outcome |
| ---------------------- | -------------------------------- | ------- |
| NestJS + React         | Proven, scalable, good ecosystem | ✓ Good  |
| TypeORM                | Works well with PostgreSQL       | ✓ Good  |
| Socket.IO              | Real-time updates requirement    | ✓ Good  |
| OpenAI for AI features | Best-in-class for NLP tasks      | ✓ Good  |

## Current Milestone: v1.1 Schema Fixes & Optimization

**Goal:** Fix broken database schema issues and optimize for performance across the entire application

**Target features:**

- Fix entity-to-migration mismatches and type inconsistencies
- Add missing indexes for query performance
- Optimize database queries and relationships
- Clean up orphaned data and broken references
- Improve schema documentation and type safety
