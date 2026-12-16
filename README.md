# Vitta (finance manager)

**Production-Ready | 141+ API Endpoints**

An intelligent, unified platform for tracking, managing, and analyzing personal and group finances with AI-powered features.

## Overview

Vitta helps individuals and groups manage their financial lives through:

- **Automated Data Capture**: Import transactions from emails, PDF statements, CSV, and Excel files
- **Intelligent Categorization**: AI-powered transaction categorization
- **Collaborative Expense Tracking**: Manage shared expenses with smart settlement algorithm
- **Real-time Analytics**: Comprehensive dashboards
- **Budget Management**: Real-time tracking with WebSocket notifications
- **Investment Tracking**: Automatic ROI calculations and portfolio analysis

## Quick Start

### Prerequisites

- Node.js 20+
- Docker & Docker Compose

### Setup

```bash
# Clone the repository
git clone <repository-url>
cd ai-based-fms

# Start Docker services
docker-compose up -d

# Install root dependencies (husky, prettier)
npm install

# Install backend dependencies
cd backend && npm install

# Return to root and install frontend dependencies
cd ../frontend && npm install

# Run database migrations
cd ../backend && npm run migration:run

# Seed default data
npm run seed

# Create admin user
npm run create-admin

# Start development servers (from project root)
cd ../frontend && npm run dev &
cd ../backend && npm run start:dev
```

### Access Points

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000/api
- **API Documentation**: http://localhost:3000/api/docs

## Key Features

### Core

- Multi-account management (bank, wallet, cash, card)
- Transaction management with automatic balance updates
- Hierarchical category system
- Budget creation and real-time tracking
- Group expense management with smart settlements
- Lend/borrow debt tracking
- Investment portfolio monitoring

### AI & Automation

- Email integration for automatic transaction extraction
- File import from PDF, CSV, and Excel
- AI-powered categorization
- Natural language chat interface

### Real-time

- WebSocket notifications
- Budget alert system
- Payment reminders

## Technology Stack

### Backend

- Node.js 20+ with TypeScript
- NestJS 10
- PostgreSQL 16 with TypeORM
- Redis 7
- Socket.IO for WebSocket

### Frontend

- React 19 with TypeScript
- Vite 7
- Tailwind CSS 4
- Shared design system `@nayanjaiswal1/kit`
- TanStack Query 5

## Development

```bash
# Run backend
cd backend && npm run start:dev

# Run frontend (in a separate terminal)
cd frontend && npm run dev

# Run backend tests
cd backend && npm test

# Run frontend tests
cd frontend && npm test

# Lint backend code
cd backend && npm run lint

# Lint frontend code
cd frontend && npm run lint
```

## Production Deployment (Docker Compose)

```bash
# 1) Create production env file
cp .env.production.example .env.production
# Edit .env.production and set secure values
```

Required before first start:

- Set `DATABASE_PASSWORD`, `REDIS_PASSWORD`, `JWT_SECRET`, `JWT_REFRESH_SECRET`
- Set `ENCRYPTION_KEY` to a secure 32-character key
- Update domain values (`FRONTEND_URL`, `CORS_ORIGIN`, OAuth redirect URIs)
- Put TLS cert files at `nginx/ssl/fullchain.pem` and `nginx/ssl/privkey.pem`

```bash
# 2) Start production stack
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build

# 3) Check health
docker compose --env-file .env.production -f docker-compose.prod.yml ps
curl -f https://fms.yourdomain.com/healthz
curl -f https://fms.yourdomain.com/api/health
```

Notes:

- Production compose runs DB migrations automatically via a one-shot `migrate` service.
- Public ports are only exposed by Nginx (`80`, `443`); DB/Redis stay internal.

## API Endpoints

Total: 141+ REST Endpoints + WebSocket

| Module       | Endpoints |
| ------------ | --------- |
| Auth         | 5         |
| Accounts     | 7         |
| Transactions | 10+       |
| Categories   | 10        |
| Budgets      | 9         |
| Groups       | 13        |
| Investments  | 8         |
| Analytics    | 7         |
| AI Service   | 6         |
| Admin        | 8         |

Full documentation at: `http://localhost:3000/api/docs`

## Project Structure

```
ai-based-fms/
├── backend/          # NestJS backend API
├── frontend/         # React frontend application
├── mobile/           # Mobile app (Capacitor)
├── shared/           # Shared TypeScript types
├── packages/         # Additional packages (flagforge-backend)
├── scripts/          # Utility scripts
├── docs/             # Documentation
├── nginx/            # Nginx configuration
├── docker-compose.yml
└── docker-compose.prod.yml
```

## License

MIT License
