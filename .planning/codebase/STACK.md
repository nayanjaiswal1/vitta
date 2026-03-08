# Technology Stack

**Analysis Date:** 2026-03-08

## Languages

**Primary:**

- TypeScript 5.3.3 - Backend API (NestJS), Frontend (React), Mobile (React Native/Expo)
- JavaScript - Legacy support in some packages

**Secondary:**

- Python (scripts only) - Not detected in core codebase

## Runtime

**Environment:**

- Node.js (latest LTS) - Backend and frontend development

**Package Manager:**

- npm - Used across all projects
- Lockfile: `package-lock.json` (present in all projects)

## Frameworks

**Backend:**

- NestJS 10.3.3 - Core API framework
- Express.js 10.3.3 - Underlying HTTP server

**Frontend:**

- React 18.2.0 - UI framework
- Vite 5.1.3 - Build tool and dev server

**Mobile:**

- Expo 55.0.5 - React Native development framework
- React Native 0.83.2 - Mobile runtime

**Testing:**

- Backend: Jest 29.7.0 with ts-jest
- Frontend: Vitest 1.3.0

**Build/Dev:**

- NestJS CLI 10.3.2 - Backend scaffolding
- TypeScript 5.3.3 - Type checking and transpilation

## Key Dependencies

**API & Data:**

- TypeORM 0.3.20 - Database ORM
- PostgreSQL client (pg 8.11.3) - Database driver
- Redis 4.6.13 - Caching and session storage
- Socket.io 4.8.1 - Real-time communication

**Authentication & Security:**

- Passport.js 0.7.0 - Auth strategies
- JWT (@nestjs/jwt 10.2.0) - Token management
- Bcryptjs 3.0.3 - Password hashing
- Helmet 7.1.0 - Security headers

**AI & Document Processing:**

- OpenAI 4.28.0 - AI-powered features
- Google Gemini (googleapis 166.0.0) - Alternative AI
- PDF.js (pdfjs-dist 5.4.394) - PDF rendering
- PDFKit 0.17.2 - PDF generation
- Cheerio 1.1.2 - HTML parsing
- XLSX 0.18.5 - Excel file handling
- ExcelJS 4.4.0 - Excel file generation
- csv-parser 3.0.0 - CSV parsing

**Email & Communication:**

- Nodemailer 6.9.9 - Email sending
- IMAP (imap 0.8.19) - Email receiving
- Mailparser 3.6.9 - Email parsing
- Twilio 5.4.3 - SMS notifications

**Payments:**

- Stripe 20.1.2 - Payment processing

**File Storage:**

- AWS S3 SDK (@aws-sdk/client-s3 3.576.0) - Cloud storage

**UI & State Management:**

- Material UI (@mui/material 7.3.5) - Component library
- Radix UI primitives - Headless UI components
- TanStack Query 5.22.2 - Server state management
- Zustand 4.5.1 - Client state management
- React Router 6.22.1 - Navigation
- Tailwind CSS 3.4.1 - Styling
- Recharts 2.12.0 - Data visualization
- React Hook Form 7.66.0 - Form handling
- Zod 3.25.76 - Schema validation

**Internationalization:**

- i18next 25.6.2 - Internationalization
- react-i18next 16.3.0 - React bindings

## Configuration

**Environment:**

- dotenv 17.2.3 - Environment variable loading
- Config via @nestjs/config 3.2.0 - Backend configuration management

**Build:**

- `backend/tsconfig.json` - TypeScript config (ES2021, strict mode disabled)
- `frontend/vite.config.ts` - Vite bundler config with PWA, compression
- `frontend/tsconfig.json` - Frontend TypeScript config

## Platform Requirements

**Development:**

- Docker & Docker Compose - Local development stack
- Node.js 18+ - Runtime
- PostgreSQL 16 - Database
- Redis 7 - Caching

**Production:**

- Node.js server - Backend hosting
- PostgreSQL database - Data persistence
- Redis - Session/caching
- S3-compatible storage - File storage

---

_Stack analysis: 2026-03-08_
