# Technology Stack

**Analysis Date:** 2026-03-05

## Languages

**Primary:**
- TypeScript 5.3.3 - Used across all projects (backend, frontend, mobile)

**Secondary:**
- JavaScript - Legacy support in some configurations

## Runtime

**Environment:**
- Node.js 20.x (development target)
- React Native 0.83.2 (mobile)

**Package Manager:**
- npm (all projects)
- Lockfile: `package-lock.json` (present in all projects)

## Frameworks

### Backend (NestJS)
- **NestJS** 10.3.3 - Core framework for building scalable Node.js applications
- **Express** 10.3.3 - HTTP server adapter
- **TypeORM** 0.3.20 - Database ORM

### Frontend (React + Vite)
- **React** 18.2.0 - UI library
- **Vite** 5.1.3 - Build tool and dev server
- **React Router DOM** 6.22.1 - Client-side routing
- **Zustand** 4.5.1 - State management
- **TanStack Query** 5.22.2 - Server state management

### Mobile (React Native + Expo)
- **Expo** 55.0.4 - Development platform
- **React Native** 0.83.2 - Mobile framework
- **React Navigation** 7.x - Navigation

### Testing
- **Jest** 29.7.0 - Backend unit testing
- **Vitest** 1.3.0 - Frontend testing
- **React Testing Library** 14.2.1 - Frontend component testing

## Key Dependencies

### Backend Critical
- **@nestjs/typeorm** 10.0.2 - TypeORM integration
- **@nestjs/jwt** 10.2.0 - JWT authentication
- **@nestjs/passport** 10.0.3 - Passport authentication
- **pg** 8.11.3 - PostgreSQL driver
- **redis** 4.6.13 - Redis client
- **@nestjs/bull** 10.1.1 - Queue processing (BullMQ)
- **@nestjs/schedule** 4.0.1 - Cron jobs
- **class-validator** 0.14.1 - DTO validation
- **class-transformer** 0.5.1 - DTO transformation

### AI & Document Processing
- **openai** 4.28.0 - OpenAI GPT API client
- **googleapis** 166.0.0 - Google AI APIs (Gemini)
- **pdf-lib** 1.17.1 - PDF manipulation
- **pdfkit** 0.17.2 - PDF generation
- **exceljs** 4.4.0 - Excel file handling
- **xlsx** 0.18.5 - Excel parsing
- **cheerio** 1.1.2 - HTML parsing

### Authentication & Security
- **passport-jwt** 4.0.1 - JWT strategy
- **passport-local** 1.0.0 - Local auth
- **bcryptjs** 3.0.3 - Password hashing
- **speakeasy** 2.0.0 - TOTP (2FA)
- **stripe** 20.1.2 - Payment processing

### Email & Communication
- **nodemailer** 6.9.9 - Email sending
- **imap** 0.8.19 - IMAP access
- **mailparser** 3.6.9 - Email parsing

### Frontend UI
- **@mui/material** 7.3.5 - Material UI components
- **@radix-ui/react-*** - Various Radix UI primitives
- **recharts** 2.12.0 - Charting library
- **react-hook-form** 7.66.0 - Form handling
- **zod** 3.25.76 - Schema validation
- **tailwindcss** 3.4.1 - CSS framework
- **lucide-react** 0.323.0 - Icons

### Mobile Specific
- **react-native-paper** 5.15.0 - Material design
- **react-native-chart-kit** 6.12.0 - Charts
- **@react-native-async-storage/async-storage** 3.0.1 - Local storage
- **zustand** 5.0.11 - State management

## Configuration

### Environment Configuration
- **@nestjs/config** 3.2.0 - Environment variable management
- Configuration via `.env` files
- Environment-specific configs in `backend/src/config/`

### Key Configuration Files
- `backend/tsconfig.json` - TypeScript config
- `backend/src/config/database.config.ts` - Database setup
- `backend/src/config/redis.config.ts` - Redis setup
- `backend/src/config/jwt.config.ts` - JWT settings
- `backend/src/config/oauth.config.ts` - OAuth providers
- `frontend/vite.config.ts` - Vite build config
- `frontend/tailwind.config.js` - Tailwind CSS config

### Build & Linting
- **Prettier** 3.2.5 - Code formatting
- **ESLint** 8.56.0 - Code linting
- Prettier config: `.prettierrc` (2 spaces, single quotes, semicolons)

## Platform Requirements

### Development
- Node.js 20.x
- Docker & Docker Compose (for services)
- PostgreSQL 16
- Redis 7

### Production
- Node.js runtime
- PostgreSQL database
- Redis for caching/sessions
- SMTP server for emails

---

*Stack analysis: 2026-03-05*
