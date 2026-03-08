# External Integrations

**Analysis Date:** 2026-03-08

## APIs & External Services

**AI Services:**

- OpenAI - AI-powered transaction categorization and insights
  - SDK: `openai` v4.28.0
  - Env: `OPENAI_API_KEY`, `OPENAI_MODEL` (default: gpt-4o-mini)

- Google Gemini - Alternative AI for document processing
  - SDK: `googleapis` v166.0.0
  - Env: `GEMINI_API_KEY`

**OAuth Providers:**

- Google OAuth - User authentication and Gmail sync
  - SDK: `google-auth-library` v10.5.0
  - Env: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`
  - Used for: Sign in with Google, Gmail transaction import

- Microsoft OAuth - Alternative authentication
  - Env: `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `MICROSOFT_REDIRECT_URI`

- GitHub OAuth - Alternative authentication
  - Env: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_REDIRECT_URI`

## Data Storage

**Databases:**

- PostgreSQL 16
  - Connection: Configured via `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_USER`, `DATABASE_PASSWORD`, `DATABASE_NAME`
  - Client: TypeORM 0.3.20 with `pg` driver
  - SSL: Configurable via `DATABASE_SSL`

**Caching:**

- Redis 7
  - Connection: Configured via `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`, `REDIS_DB`
  - Uses: Bull queue, session storage, general caching

**File Storage:**

- AWS S3 (or S3-compatible)
  - SDK: `@aws-sdk/client-s3` v3.576.0
  - Config: `storage.s3.bucket`, `storage.s3.region`, `storage.s3.endpoint`, `storage.s3.accessKeyId`, `storage.s3.secretAccessKey`
  - Used for: Document uploads, statement imports
  - Fallback: Local filesystem storage available

## Authentication & Identity

**Auth Provider:**

- Custom JWT-based authentication
  - Implementation: Passport.js with JWT strategy
  - Tokens: `JWT_SECRET`, `JWT_REFRESH_SECRET` for access/refresh tokens
  - Expiration: Configurable via `JWT_EXPIRATION` (default: 15m), `JWT_REFRESH_EXPIRATION` (default: 7d)

- Two-factor authentication
  - Implementation: Speakeasy for TOTP
  - SMS delivery: Twilio

## Monitoring & Observability

**Error Tracking:**

- Not explicitly configured - uses Winston for logging

**Logs:**

- Winston 3.19.0 with daily rotate file transport
- Config: `backend/src/common/config/logger.config.ts`
- Log levels controlled via `LOG_LEVEL` env var

## CI/CD & Deployment

**Hosting:**

- Self-hosted (Docker-based deployment)
- Docker Compose for orchestration
- Nginx for reverse proxy (infrastructure folder)

**CI Pipeline:**

- Not explicitly configured in repository

## Environment Configuration

**Required env vars:**

_Database:_

- `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_USER`, `DATABASE_PASSWORD`, `DATABASE_NAME`

_Redis:_

- `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` (optional), `REDIS_DB`

_JWT:_

- `JWT_SECRET` (min 32 chars), `JWT_REFRESH_SECRET`

_Encryption:_

- `ENCRYPTION_KEY` (exactly 32 chars for production)

_Application:_

- `NODE_ENV`, `PORT`, `API_PREFIX`
- `FRONTEND_URL`, `CORS_ORIGIN`

**Optional integrations:**

- `OPENAI_API_KEY`, `GEMINI_API_KEY` - AI features
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` - Payments
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` - SMS
- `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASSWORD` - Email
- `IMAP_HOST`, `IMAP_PORT`, `IMAP_USER`, `IMAP_PASSWORD` - Email sync
- AWS S3 credentials - File storage

**Secrets location:**

- Backend: `.env` file (development), environment variables (production)
- Frontend: `.env` file with `VITE_` prefix for client-side vars

## Webhooks & Callbacks

**Incoming:**

- Stripe webhooks - Payment events
  - Endpoint: Configured via `STRIPE_WEBHOOK_SECRET`
  - Route: `/payment/webhook`

**Outgoing:**

- OAuth callbacks - Google, Microsoft, GitHub authentication
  - Routes: `/auth/callback/google`, `/oauth/callback/microsoft`, `/oauth/callback/github`
  - Gmail sync callback: `/email/callback`

## Payment Processing

**Stripe Integration:**

- Subscription management with multiple pricing tiers
- Plans: Basic, Premium, Enterprise (monthly/yearly)
- Config: Price IDs via `STRIPE_BASIC_MONTHLY_PRICE_ID`, etc.
- Webhook handling for subscription events

## Email Integration

**Outbound (SMTP):**

- Nodemailer with Gmail SMTP
- Config: `MAIL_HOST` (smtp.gmail.com), `MAIL_PORT` (587), `MAIL_USER`, `MAIL_PASSWORD`

**Inbound (IMAP):**

- IMAP for Gmail transaction sync
- Config: `IMAP_HOST`, `IMAP_PORT`, `IMAP_USER`, `IMAP_PASSWORD`, `IMAP_TLS`
- Uses: Mailparser for email parsing

---

_Integration audit: 2026-03-08_
