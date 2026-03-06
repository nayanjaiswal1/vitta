# Project Features and Issues List

This document provides a comprehensive overview of the features implemented (or planned) in the Finance Management System (FMS) and the known issues, technical debt, and areas for improvement associated with each.

## 1. Core Financial Features

### 1.1 Account Management

- **Description:** Manage multiple account types (bank, wallet, cash, credit cards).
- **Issues:**
  - **Performance:** Currently using client-side filtering for accounts; needs server-side filtering and pagination for users with many accounts.
  - **Type Safety:** Type assertions (`as any`) used in account-related services.

### 1.2 Transaction Management

- **Description:** Track income and expenses with automatic balance updates and categorization.
- **Issues:**
  - **Type Safety:** Extensive use of `as any` in `transactions.service.ts`.
  - **Testing:** One of the few areas with a spec file, but coverage could be improved.
  - **Performance:** Potential N+1 query risks in transaction listings.

### 1.3 Hierarchical Categories

- **Description:** Organize transactions into a nested category system.
- **Issues:**
  - **Complexity:** Managing deep hierarchies can lead to performance issues in tree traversal.

### 1.4 Budget Management

- **Description:** Create and track budgets in real-time with alert notifications.
- **Issues:**
  - **Performance:** N+1 query risks identified in `budgets.service.ts`.
  - **Integration:** Ensuring real-time WebSocket alerts trigger correctly across all platforms.

### 1.5 Group Expenses & Settlements

- **Description:** Collaborative expense tracking for groups with a smart settlement algorithm.
- **Issues:**
  - **Complexity:** Settlement algorithm logic is sensitive and needs rigorous testing (currently lacking).

### 1.6 Investment Tracking

- **Description:** Monitor investment portfolios with ROI calculations.
- **Issues:**
  - **Complexity:** Financial calculations for ROI need verification and unit tests.

## 2. AI & Automation Features

### 2.1 Email Integration

- **Description:** Automatically extract transaction data from emails (Gmail integration).
- **Issues:**
  - **Status:** Implementation is incomplete with several TODOs in `email.service.ts`.
  - **Fragility:** Email parsing and categorization pipeline is considered fragile with multiple failure points.
  - **Testing:** No tests found for email processing.

### 2.2 File Import (PDF, CSV, Excel)

- **Description:** Import transaction data from bank statements and spreadsheets.
- **Issues:**
  - **Complexity:** `document-processing.service.ts` is over 1000 lines and handles too many responsibilities (PDF parsing, password protection, etc.).
  - **Fragility:** Highly dependent on external parsing logic which may fail on different statement formats.

### 2.3 AI Chatbot & Natural Language Processing

- **Description:** Natural language interface for querying financial data and performing actions.
- **Issues:**
  - **UI Complexity:** `AIChatbot.tsx` is a large, complex component that needs decomposition.
  - **Reliability:** Accuracy of NL-to-Action mapping needs continuous monitoring and testing.

### 2.4 AI-Powered Categorization

- **Description:** Automatically categorize transactions based on descriptions using machine learning.
- **Issues:**
  - **Fragility:** Classification pipeline has multiple stages that can return null on failure without clear error paths.

## 3. System & Administrative Features

### 3.1 User Authentication & Authorization

- **Description:** Secure login, registration, OAuth integration, and 2FA.
- **Issues:**
  - **Architecture:** `auth.service.ts` is a "God Service" with 1500+ lines; needs splitting into AuthService, SessionService, and OAuthService.
  - **Security:** OAuth tokens are currently stored as plain text in the database.
  - **Security:** Demo user passwords are hardcoded in seed scripts.

### 3.2 Household Management

- **Description:** Manage family/household finances, allowances, and privacy rules.
- **Issues:**
  - **Status:** Multiple endpoints in `households.controller.ts` are unimplemented (TODOs).
  - **Fragility:** Allowance and privacy rule logic is complex and lacks tests.

### 3.3 GDPR & Data Privacy

- **Description:** Features for data export, account deletion, and privacy compliance.
- **Issues:**
  - **Type Safety:** Type assertions (`as any`) used extensively in `gdpr.service.ts`.

### 3.4 Dashboards & Analytics

- **Description:** Visual representation of financial health and spending patterns.
- **Issues:**
  - **Performance:** N+1 query risks identified in `analytics.service.ts` and `dashboard.service.ts`.
  - **Complexity:** Large monolithic services (e.g., `insights.service.ts` > 1000 lines).

## 4. General System-Wide Issues

### 4.1 Technical Debt

- **Type Safety:** Widespread use of `as any` across most backend services.
- **Incomplete Implementations:** Numerous TODOs in controllers and services.
- **Testing:** Critically low test coverage (~99% of backend services have no unit tests).
- **Monolithic Services:** Several services exceed 1000 lines, violating the Single Responsibility Principle.

### 4.2 Security Concerns

- **Hardcoded Credentials:** Seed scripts contain demo passwords.
- **Encryption:** Weak default encryption key used in development; OAuth tokens not encrypted at rest.

### 4.3 Performance & Scaling

- **N+1 Queries:** Common pattern in many services using TypeORM QueryBuilder.
- **Logging:** Excessive `console.log` calls instead of a structured logger.
- **Database Indexing:** Missing indexes on frequently queried columns (userId, householdId).
- **File Storage:** Local filesystem storage is not suitable for horizontal scaling (needs S3/Object Storage).

### 4.4 Error Handling

- **Inconsistency:** Error handling patterns vary across services, leading to inconsistent API responses.

---

_Last Updated: 2026-03-06_
