# AI-Based Financial Management System

## Overview
Full-stack financial management application with AI-powered insights, transaction tracking, budgeting, and multi-currency support.

## Tech Stack
**Backend:** Node.js, Express, TypeScript, Prisma, PostgreSQL
**Frontend:** React, TypeScript, Tailwind CSS
**AI/ML:** Natural language processing for transaction categorization and insights

## Core Features
- **Transactions:** Auto-categorization, multi-currency, recurring, split tracking
- **Budgets:** Category-based limits, progress tracking, alerts
- **Accounts:** Multi-account management, balance tracking
- **Reports:** Income/expense analysis, trend visualization, export (PDF/CSV)
- **Social:** Lend/borrow tracking, group expense splitting
- **AI:** Smart categorization, spending insights, anomaly detection

## Project Structure
```
backend/
├── src/
│   ├── modules/         # Feature modules (auth, transactions, budgets, etc.)
│   ├── config/          # Database, middleware configs
│   └── server.ts        # Express app entry
frontend/
├── src/
│   ├── features/        # Feature-based organization
│   ├── components/      # Shared UI components
│   └── services/        # API clients
```

## Key Modules
- **Auth:** JWT-based authentication, user management
- **Transactions:** CRUD, filtering, categorization, import/export
- **Budgets:** Period-based budgeting, spending tracking
- **Accounts:** Multi-account support, balance management
- **Categories:** Hierarchical categorization, custom tags
- **Reports:** Analytics, visualization, exports
- **AI Services:** NLP categorization, spending insights

## Database Schema
Key entities: Users, Accounts, Transactions, Categories, Budgets, Tags, Groups, Lend/Borrow records

## API Design
RESTful endpoints organized by resource:
- `/api/auth` - Authentication
- `/api/transactions` - Transaction management
- `/api/budgets` - Budget operations
- `/api/accounts` - Account management
- `/api/reports` - Analytics and reports
- `/api/ai` - AI-powered features

## Development
```bash
# Backend
cd backend && npm install && npm run start:dev

# Frontend
cd frontend && npm install && npm start
```

## Configuration
- Environment variables in `.env`
- Database: PostgreSQL via Prisma
- Port: Backend (3000), Frontend (3001)

## Recent Updates
- Added table/card view toggle for budget details
- Implemented auto-tagging for transactions
- Enhanced UI components (modals, forms, tables)
- Added transaction import functionality
- Improved budget progress visualization
