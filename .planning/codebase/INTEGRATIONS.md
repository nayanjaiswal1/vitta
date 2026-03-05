# External Integrations

**Analysis Date:** 2026-03-05

## APIs & External Services

### AI & Machine Learning
- **OpenAI** - AI-powered features
  - SDK/Client: `openai` npm package
  - Models: gpt-4o-mini, gpt-3.5-turbo, gpt-4, gpt-4o
  - Usage: Chat assistant, document processing, transaction categorization
  - Env: `OPENAI_API_KEY`, `OPENAI_MODEL`

- **Google Gemini** - Document processing
  - SDK/Client: `googleapis` npm package
  - Features: Native PDF vision, image processing, structured JSON output
  - Env: `GEMINI_API_KEY`

### OAuth & Authentication
- **Google OAuth** - User authentication
  - Implementation: Passport.js strategy + custom OAuth flow
  - Env: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
  - Redirect: `/auth/callback/google`

- **Microsoft OAuth** - User authentication (optional)
  - Implementation: Passport.js strategy
  - Env: `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`

- **GitHub OAuth** - User authentication (optional)
  - Implementation: Passport.js strategy
  - Env: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`

### Email Integration
- **Gmail API** - Email sync and transaction extraction
  - SDK: `googleapis` (Gmail v1)
  - Scope: `https://www.googleapis.com/auth/gmail.readonly`
  - Usage: Automatic transaction import from email receipts
  - Endpoint: `https://gmail.googleapis.com/gmail/v1/users/me/messages`

- **SMTP** - Email sending
  - Library: `nodemailer`
  - Env: `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASSWORD`
  - Default: smtp.gmail.com

- **IMAP** - Email access
  - Library: `imap` + `mailparser`
  - Env: `IMAP_HOST`, `IMAP_PORT`, `IMAP_USER`, `IMAP_PASSWORD`
  - Support: Gmail, Outlook, Yahoo, custom IMAP

## Data Storage

### Databases
- **PostgreSQL** 16
  - Driver: `pg` npm package
  - ORM: TypeORM
  - Connection: Environment variables (`DATABASE_HOST`, `DATABASE_PORT`, etc.)
  - Port (local): 5433 (mapped from 5432)

- **TypeORM** - Database ORM
  - Entities: `backend/src/database/entities/`
  - Migrations: `backend/src/database/migrations/`
  - Synchronize: Only in development mode

### Caching
- **Redis** 7
  - Client: `redis` npm package (v4)
  - Usage: Session storage, caching, BullMQ queues
  - Port (local): 6380 (mapped from 6379)
  - Env: `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`

### File Storage
- **Local filesystem** (uploads directory)
  - Configured in `backend/src/config/upload.config.ts`
  - Env: `UPLOAD_PATH`, `MAX_FILE_SIZE`

## Authentication & Identity

**Auth Provider:**
- Custom JWT-based authentication with Passport.js
- Two-factor authentication (TOTP) via `speakeasy`
- Password hashing with `bcryptjs`
- Session management via Redis

**User Roles:**
- `user` - Standard user
- `admin` - Administrator

## Payments & Billing

### Stripe
- **Stripe** - Subscription and payment processing
  - SDK: `stripe` npm package
  - Features: Customer management, subscriptions, payment intents, invoices
  - Entities: `subscriptions`, `invoices`, `addons` tables
  - Env: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
  - Price IDs: `STRIPE_BASIC_MONTHLY_PRICE_ID`, `STRIPE_PREMIUM_MONTHLY_PRICE_ID`, `STRIPE_ENTERPRISE_MONTHLY_PRICE_ID`

## Monitoring & Observability

### Logging
- **Winston** - Structured logging
  - Transport: Daily rotating files
  - Location: `backend/logs/`
  - Config: `backend/src/common/config/logger.config.ts`

### Error Tracking
- Not explicitly configured (could integrate Sentry, etc.)

## CI/CD & Deployment

### Hosting
- Docker-based deployment
- `docker-compose.yml` for development
- `docker-compose.prod.yml` for production

### Infrastructure
- **nginx** - Reverse proxy (at root level)
- **Docker** - Containerization

## Environment Configuration

### Required env vars (Backend)
```
NODE_ENV=development|production
PORT=3000
API_PREFIX=api

# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=fms_user
DATABASE_PASSWORD=***
DATABASE_NAME=fms_db

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT
JWT_SECRET=***
JWT_EXPIRATION=7d

# Encryption
ENCRYPTION_KEY=***

# AI
OPENAI_API_KEY=***
GEMINI_API_KEY=***

# OAuth
GOOGLE_CLIENT_ID=***
GOOGLE_CLIENT_SECRET=***

# Email
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USER=***
MAIL_PASSWORD=***

# Stripe
STRIPE_SECRET_KEY=sk_test_***
STRIPE_WEBHOOK_SECRET=whsec_***
```

### Required env vars (Frontend)
```
VITE_API_URL=http://localhost:3000/api
VITE_GOOGLE_CLIENT_ID=***
VITE_ENABLE_AI_FEATURES=true
VITE_ENABLE_EMAIL_INTEGRATION=true
```

## Webhooks & Callbacks

### Incoming Webhooks
- **Stripe Webhooks** - Payment events
  - Endpoint: `/payments/webhook`
  - Secret: `STRIPE_WEBHOOK_SECRET`
  - Events: subscription.created, subscription.updated, payment_intent.succeeded, etc.

### OAuth Callbacks
- Google: `/auth/callback/google` (frontend), `/oauth/callback/google` (backend)
- Microsoft: `/oauth/callback/microsoft`
- GitHub: `/oauth/callback/github`
- Gmail: `/email/callback`

## Real-time Communication

### WebSocket
- **Socket.IO** 4.8.1
- Backend: `@nestjs/websockets`, `@nestjs/platform-socket.io`
- Frontend: `socket.io-client`
- Feature flag: `ENABLE_WEBSOCKET` (default: false)
- Purpose: Real-time transaction updates, notifications

---

*Integration audit: 2026-03-05*
