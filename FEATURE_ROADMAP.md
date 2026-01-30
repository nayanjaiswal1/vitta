# 🚀 FMS Feature Roadmap

> **AI-Based Financial Management System - Future Development Plan**
> 
> Last Updated: 2026-01-31

---

## 📊 Current Feature Summary

| Category | Implemented Features |
|----------|---------------------|
| **Core Features** | Accounts, Transactions, Budgets, Categories, Tags |
| **Social/Collaborative** | Groups, Shared Expenses, Lend/Borrow, Friends |
| **AI Features** | Auto-categorization, Receipt parsing, Chat interface, Duplicate detection, Budget suggestions |
| **Analytics** | KPI cards, Spending trends, Category breakdown, Period comparisons |
| **Insights** | Financial health score, Savings opportunities, Anomaly detection, Predictions |
| **Admin** | Job monitoring, User management, Audit logs |
| **Integrations** | Email sync, CSV/Excel/PDF import, Document processing |
| **Investment** | Portfolio tracking, ROI calculations, Performance metrics |

---

## 🎯 Priority Features Roadmap

### Phase 1: High Priority (Next 4-6 Weeks)

---

### 1. 🎯 Financial Goals & Savings Targets

**Priority:** ⭐⭐⭐⭐⭐ (Highest)
**Effort:** 2-3 weeks
**Impact:** Game-changer for user engagement

#### Description
Enable users to set and track financial goals like emergency funds, vacation savings, or house down payments with visual progress and AI-powered optimization.

#### Features
- [ ] Goal creation wizard (name, target amount, deadline, icon/color)
- [ ] Link goals to specific accounts (savings accounts)
- [ ] Progress tracking with percentage and visual milestones
- [ ] Auto-allocation suggestions based on income
- [ ] AI-powered tips to reach goals faster
- [ ] Goal completion celebrations and achievements
- [ ] Multiple simultaneous goals with priority ordering
- [ ] Goal templates (Emergency Fund 6-month, Vacation, Car, House)

#### Database Schema
```sql
CREATE TABLE goals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  target_amount DECIMAL(12,2) NOT NULL,
  current_amount DECIMAL(12,2) DEFAULT 0,
  deadline DATE,
  linked_account_id UUID REFERENCES accounts(id),
  icon VARCHAR(50),
  color VARCHAR(7),
  priority INTEGER DEFAULT 1,
  status VARCHAR(20) DEFAULT 'active', -- active, paused, completed, abandoned
  auto_contribute BOOLEAN DEFAULT false,
  auto_contribute_amount DECIMAL(12,2),
  auto_contribute_frequency VARCHAR(20), -- weekly, monthly, per-paycheck
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE goal_contributions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  amount DECIMAL(12,2) NOT NULL,
  transaction_id UUID REFERENCES transactions(id),
  is_automatic BOOLEAN DEFAULT false,
  note TEXT,
  contributed_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE goal_milestones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  percentage INTEGER NOT NULL, -- 25, 50, 75, 100
  reached_at TIMESTAMP,
  celebration_shown BOOLEAN DEFAULT false
);
```

#### API Endpoints
```
POST   /api/goals                    - Create goal
GET    /api/goals                    - List user goals
GET    /api/goals/:id                - Get goal details
PUT    /api/goals/:id                - Update goal
DELETE /api/goals/:id                - Delete goal
POST   /api/goals/:id/contribute     - Add contribution
GET    /api/goals/:id/progress       - Get progress & predictions
GET    /api/goals/suggestions        - AI goal suggestions
POST   /api/goals/:id/pause          - Pause goal
POST   /api/goals/:id/resume         - Resume goal
```

#### UI Components
- `GoalsPage.tsx` - Main goals dashboard
- `GoalCard.tsx` - Individual goal progress card
- `CreateGoalModal.tsx` - Goal creation wizard
- `GoalProgressRing.tsx` - Circular progress visualization
- `ContributeModal.tsx` - Quick contribution form
- `GoalMilestone.tsx` - Milestone celebration component

---

### 2. 📅 Recurring Transactions & Bill Management

**Priority:** ⭐⭐⭐⭐⭐ (Highest)
**Effort:** 2-3 weeks
**Impact:** Daily value for users

#### Description
Automatically detect, track, and predict recurring transactions like subscriptions, bills, and salary. Provides a bill calendar and smart alerts.

#### Features
- [ ] Auto-detect recurring patterns from transaction history
- [ ] Manual recurring transaction creation
- [ ] Bill calendar with upcoming payments
- [ ] Subscription tracker (detect Netflix, Spotify, etc.)
- [ ] Predict future cash flow based on recurrence
- [ ] Alert when recurring charge amount changes
- [ ] Alert when expected bill doesn't arrive
- [ ] Skip/pause recurring transaction temporarily
- [ ] Annual subscription cost summary
- [ ] "Hidden subscriptions" detector

#### Database Schema
```sql
CREATE TABLE recurring_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  amount DECIMAL(12,2) NOT NULL,
  category_id UUID REFERENCES categories(id),
  account_id UUID REFERENCES accounts(id),
  type VARCHAR(20) NOT NULL, -- income, expense
  frequency VARCHAR(20) NOT NULL, -- daily, weekly, biweekly, monthly, quarterly, yearly
  frequency_day INTEGER, -- day of week (1-7) or day of month (1-31)
  start_date DATE NOT NULL,
  end_date DATE, -- null = ongoing
  last_occurrence DATE,
  next_expected_date DATE,
  auto_detected BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  variance_threshold DECIMAL(5,2) DEFAULT 10.00, -- % change alert threshold
  notification_days_before INTEGER DEFAULT 3,
  tags TEXT[], -- subscription, bill, salary, etc.
  merchant_pattern VARCHAR(255), -- regex for matching transactions
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE recurring_occurrences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  recurring_id UUID NOT NULL REFERENCES recurring_transactions(id) ON DELETE CASCADE,
  transaction_id UUID REFERENCES transactions(id),
  expected_date DATE NOT NULL,
  expected_amount DECIMAL(12,2) NOT NULL,
  actual_date DATE,
  actual_amount DECIMAL(12,2),
  status VARCHAR(20) DEFAULT 'pending', -- pending, matched, missed, skipped
  variance_amount DECIMAL(12,2),
  variance_alert_sent BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_recurring_user ON recurring_transactions(user_id);
CREATE INDEX idx_recurring_next ON recurring_transactions(next_expected_date);
CREATE INDEX idx_occurrences_date ON recurring_occurrences(expected_date);
```

#### API Endpoints
```
GET    /api/recurring                     - List recurring transactions
POST   /api/recurring                     - Create recurring transaction
GET    /api/recurring/:id                 - Get recurring details
PUT    /api/recurring/:id                 - Update recurring
DELETE /api/recurring/:id                 - Delete recurring
POST   /api/recurring/detect              - Auto-detect from history
GET    /api/recurring/calendar            - Get bill calendar view
GET    /api/recurring/upcoming            - Next 30 days expected
POST   /api/recurring/:id/skip            - Skip next occurrence
POST   /api/recurring/:id/match/:txId     - Match transaction to occurrence
GET    /api/recurring/subscriptions       - Subscription summary
GET    /api/recurring/cashflow-forecast   - Projected cash flow
```

#### UI Components
- `RecurringPage.tsx` - Recurring transactions management
- `BillCalendar.tsx` - Calendar view of upcoming bills
- `SubscriptionTracker.tsx` - Subscription list with costs
- `RecurringCard.tsx` - Individual recurring transaction
- `DetectRecurringModal.tsx` - Auto-detection wizard
- `CashFlowForecast.tsx` - Future balance prediction chart

---

### 3. 📈 Net Worth Tracker & Wealth Dashboard

**Priority:** ⭐⭐⭐⭐
**Effort:** 2 weeks
**Impact:** High-value visualization

#### Description
Track total net worth over time including all assets (property, vehicles, investments) and liabilities (mortgages, loans). Visualize wealth growth.

#### Features
- [ ] Manual asset tracking (property, vehicles, valuables, crypto)
- [ ] Liability tracking with payoff schedules
- [ ] Real-time net worth calculation
- [ ] Net worth history chart (line chart over time)
- [ ] Asset allocation pie chart
- [ ] Debt-to-asset ratio tracking
- [ ] Year-over-year comparison
- [ ] Net worth milestones (first $10k, $100k, etc.)
- [ ] What-if scenarios (mortgage payoff, investment growth)

#### Database Schema
```sql
CREATE TABLE assets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL, -- property, vehicle, investment, cash, crypto, valuable, other
  current_value DECIMAL(14,2) NOT NULL,
  purchase_value DECIMAL(14,2),
  purchase_date DATE,
  linked_account_id UUID REFERENCES accounts(id), -- for bank/investment accounts
  appreciation_rate DECIMAL(5,2), -- annual % for projections
  notes TEXT,
  icon VARCHAR(50),
  is_liquid BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE liabilities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL, -- mortgage, auto_loan, student_loan, credit_card, personal_loan, other
  original_amount DECIMAL(14,2) NOT NULL,
  current_balance DECIMAL(14,2) NOT NULL,
  interest_rate DECIMAL(5,2),
  minimum_payment DECIMAL(12,2),
  due_date DATE,
  linked_account_id UUID REFERENCES accounts(id), -- for credit cards
  payoff_date DATE, -- estimated
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE net_worth_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL,
  total_assets DECIMAL(14,2) NOT NULL,
  total_liabilities DECIMAL(14,2) NOT NULL,
  net_worth DECIMAL(14,2) NOT NULL,
  assets_breakdown JSONB, -- {property: 500000, investments: 50000, ...}
  liabilities_breakdown JSONB, -- {mortgage: 400000, credit_card: 5000, ...}
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, snapshot_date)
);

CREATE INDEX idx_snapshots_user_date ON net_worth_snapshots(user_id, snapshot_date DESC);
```

#### API Endpoints
```
GET    /api/net-worth                     - Get current net worth summary
GET    /api/net-worth/history             - Get net worth history
POST   /api/net-worth/snapshot            - Create manual snapshot
GET    /api/assets                        - List assets
POST   /api/assets                        - Create asset
PUT    /api/assets/:id                    - Update asset value
DELETE /api/assets/:id                    - Delete asset
GET    /api/liabilities                   - List liabilities
POST   /api/liabilities                   - Create liability
PUT    /api/liabilities/:id               - Update liability
DELETE /api/liabilities/:id               - Delete liability
GET    /api/net-worth/projection          - Project future net worth
```

#### UI Components
- `NetWorthPage.tsx` - Main wealth dashboard
- `NetWorthChart.tsx` - Historical line chart
- `AssetAllocationPie.tsx` - Asset breakdown visualization
- `AssetCard.tsx` / `LiabilityCard.tsx` - Individual items
- `AddAssetModal.tsx` / `AddLiabilityModal.tsx`
- `NetWorthMilestones.tsx` - Milestone celebrations

---

### Phase 2: Medium Priority (6-10 Weeks)

---

### 4. 💳 Bank Account Aggregation (Plaid Integration)

**Priority:** ⭐⭐⭐⭐
**Effort:** 3-4 weeks
**Impact:** Ultimate automation

#### Description
Connect directly to real bank accounts via Plaid or Open Banking APIs for automatic transaction syncing and real-time balance updates.

#### Features
- [ ] Plaid Link integration for account connection
- [ ] Support for 10,000+ banks (US/UK/EU)
- [ ] Real-time transaction syncing
- [ ] Balance refresh on demand
- [ ] Transaction deduplication with manual entries
- [ ] Connection health monitoring
- [ ] Reconnection flow for expired tokens
- [ ] Multi-account support per institution
- [ ] Historical transaction import (up to 24 months)

#### Dependencies
- Plaid API subscription ($0-$500+/month based on usage)
- Alternative: Yodlee, MX, TrueLayer (Europe)

#### Database Schema
```sql
CREATE TABLE plaid_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  access_token TEXT NOT NULL ENCRYPTED,
  item_id VARCHAR(255) NOT NULL,
  institution_id VARCHAR(100),
  institution_name VARCHAR(255),
  last_sync TIMESTAMP,
  sync_status VARCHAR(20) DEFAULT 'active', -- active, error, reauth_required
  error_code VARCHAR(50),
  consent_expiry TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE linked_accounts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  plaid_item_id UUID REFERENCES plaid_items(id) ON DELETE CASCADE,
  plaid_account_id VARCHAR(255),
  last_synced_cursor VARCHAR(255),
  is_syncing BOOLEAN DEFAULT false,
  sync_frequency INTEGER DEFAULT 6, -- hours
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### API Endpoints
```
POST   /api/plaid/link-token             - Create Plaid Link token
POST   /api/plaid/exchange               - Exchange public token
GET    /api/plaid/institutions           - Search institutions
POST   /api/plaid/sync/:itemId           - Trigger manual sync
DELETE /api/plaid/:itemId                - Remove connection
GET    /api/plaid/status                 - Get all connection statuses
POST   /api/plaid/update-mode            - Reconnect expired token
```

---

### 5. 🤖 AI Financial Advisor (Smart Actions)

**Priority:** ⭐⭐⭐⭐
**Effort:** 3-4 weeks
**Impact:** Differentiating feature

#### Description
Proactive AI that doesn't just provide insights but suggests and executes actions to improve financial health.

#### Features
- [ ] Smart action suggestions with one-click execution
- [ ] "Move $500 to savings" → Button to create transfer
- [ ] "You're overspending on dining" → Set budget limit
- [ ] Weekly financial health email digest
- [ ] Personalized tips based on behavior patterns
- [ ] Subscription optimization suggestions
- [ ] Bill negotiation recommendations
- [ ] Investment rebalancing alerts
- [ ] Tax optimization tips

#### Database Schema
```sql
CREATE TABLE ai_recommendations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL, -- savings, budget, subscription, investment, tax
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  potential_savings DECIMAL(12,2),
  confidence_score DECIMAL(3,2), -- 0-1
  action_type VARCHAR(50), -- create_transfer, set_budget, cancel_subscription, etc.
  action_data JSONB, -- parameters for the action
  status VARCHAR(20) DEFAULT 'pending', -- pending, accepted, dismissed, expired
  expires_at TIMESTAMP,
  accepted_at TIMESTAMP,
  dismissed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE ai_digest_preferences (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  email_digest_enabled BOOLEAN DEFAULT true,
  digest_frequency VARCHAR(20) DEFAULT 'weekly', -- daily, weekly, monthly
  digest_day INTEGER DEFAULT 1, -- 0=Sunday, 1=Monday, etc.
  include_spending_summary BOOLEAN DEFAULT true,
  include_recommendations BOOLEAN DEFAULT true,
  include_goal_progress BOOLEAN DEFAULT true,
  include_upcoming_bills BOOLEAN DEFAULT true
);
```

#### API Endpoints
```
GET    /api/ai/recommendations           - Get pending recommendations
POST   /api/ai/recommendations/:id/accept - Accept recommendation
POST   /api/ai/recommendations/:id/dismiss - Dismiss recommendation
GET    /api/ai/digest/preview            - Preview email digest
PUT    /api/ai/digest/preferences        - Update digest preferences
POST   /api/ai/analyze                   - Trigger full analysis
```

---

### 6. 💑 Household/Family Finance Management

**Priority:** ⭐⭐⭐⭐
**Effort:** 3-4 weeks
**Impact:** Expands user base

#### Description
Multi-user accounts for couples and families with shared visibility, joint budgets, and individual privacy controls.

#### Features
- [ ] Create household and invite members
- [ ] Shared dashboard view
- [ ] Joint accounts and individual accounts
- [ ] Merged transaction view
- [ ] Shared vs individual spending tracking
- [ ] Joint budgets with split contributions
- [ ] Allowances/spending limits for members
- [ ] Privacy controls (hide transactions)
- [ ] Per-member permissions (admin, member, view-only)
- [ ] Household notifications

#### Database Schema
```sql
CREATE TABLE households (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE household_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role VARCHAR(20) DEFAULT 'member', -- admin, member, view_only
  nickname VARCHAR(100),
  spending_limit DECIMAL(12,2), -- optional monthly limit
  joined_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(household_id, user_id)
);

CREATE TABLE household_accounts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  is_shared BOOLEAN DEFAULT true,
  added_by UUID REFERENCES users(id),
  added_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE transaction_visibility (
  transaction_id UUID PRIMARY KEY REFERENCES transactions(id) ON DELETE CASCADE,
  is_private BOOLEAN DEFAULT false,
  visible_to UUID[], -- specific user IDs, null = all household members
  hidden_from_household BOOLEAN DEFAULT false
);

CREATE TABLE household_budgets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  category_id UUID REFERENCES categories(id),
  amount DECIMAL(12,2) NOT NULL,
  month DATE NOT NULL,
  contributions JSONB, -- {user_id: amount, user_id: amount}
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

### 7. 📱 Progressive Web App (PWA) Enhancement

**Priority:** ⭐⭐⭐⭐
**Effort:** 1-2 weeks
**Impact:** Mobile accessibility

#### Description
Enhance existing PWA capabilities for near-native mobile experience.

#### Features
- [ ] Install prompt optimization
- [ ] Push notifications for alerts
- [ ] Offline transaction entry
- [ ] Background sync when online
- [ ] Quick action shortcuts
- [ ] Biometric authentication (WebAuthn)
- [ ] Share target (receive shared receipts)
- [ ] Home screen widgets (if supported)
- [ ] Splash screen customization
- [ ] Full-screen experience

#### Files to Update
- `manifest.json` - PWA manifest
- `service-worker.ts` - Enhanced SW
- `src/hooks/useInstallPrompt.ts`
- `src/components/InstallBanner.tsx`
- `src/hooks/usePushNotifications.ts`

---

### Phase 3: Future Enhancements (10+ Weeks)

---

### 8. 🌍 Multi-Currency Support

**Priority:** ⭐⭐⭐
**Effort:** 2-3 weeks

#### Features
- [ ] Accounts in different currencies
- [ ] Real-time exchange rates (via API)
- [ ] Auto-conversion for reports
- [ ] Travel expense tracking
- [ ] Currency gain/loss tracking
- [ ] Base currency preference

---

### 9. 📊 Advanced Reporting Suite

**Priority:** ⭐⭐⭐
**Effort:** 2-3 weeks

#### Features
- [ ] Tax preparation reports
- [ ] Annual financial summary PDF
- [ ] Cash flow statements
- [ ] Scheduled email reports
- [ ] Custom report builder
- [ ] Export to Excel/CSV/PDF

---

### 10. 🔗 Bill Pay Integration

**Priority:** ⭐⭐⭐
**Effort:** 4-5 weeks

#### Features
- [ ] Connect utility providers
- [ ] Schedule payments
- [ ] Auto-pay configuration
- [ ] Payment confirmations
- [ ] Receipt storage

---

## 📋 Implementation Checklist

### Before Starting Any Feature
- [ ] Review existing codebase patterns
- [ ] Create database migrations
- [ ] Set up feature flag (optional)
- [ ] Create Figma/sketch mockups
- [ ] Write API documentation
- [ ] Plan test coverage

### Development Workflow
1. **Backend First** - Create entities, service, controller
2. **API Testing** - Verify endpoints with Postman/Swagger
3. **Frontend Types** - Create TypeScript interfaces
4. **API Integration** - Create API service functions
5. **UI Components** - Build from smallest to largest
6. **Page Assembly** - Combine components
7. **Testing** - Unit + E2E tests
8. **Documentation** - Update CLAUDE.md

---

## 📅 Suggested Timeline

| Week | Feature | Sprint Goal |
|------|---------|-------------|
| 1-2 | Financial Goals | Backend + Basic UI |
| 3 | Financial Goals | Polish + AI integration |
| 4-5 | Recurring Transactions | Detection engine + Calendar |
| 6 | Recurring Transactions | Notifications + Forecast |
| 7-8 | Net Worth Tracker | Full implementation |
| 9-10 | Plaid Integration | Account linking |
| 11-12 | AI Advisor | Recommendations engine |
| 13-14 | Household Finance | Multi-user support |

---

## 🎯 Success Metrics

| Feature | Key Metric | Target |
|---------|------------|--------|
| Goals | Goals created per user | 2+ |
| Recurring | Auto-detected accuracy | 90%+ |
| Net Worth | Weekly check-ins | 50% users |
| Plaid | Linked accounts | 2+ per user |
| AI Advisor | Recommendation acceptance | 30%+ |
| Household | Multi-user households | 20% users |

---

## 💡 Notes

- Start with **Goals** - it's the highest impact with lowest complexity
- **Recurring Transactions** builds foundation for cash flow predictions
- **Plaid** is a game-changer but has ongoing costs ($0.30-$2 per connection/month)
- Consider **feature flags** for gradual rollout
- Each feature should have its own **Git branch** and **PR**

---

**Document Owner:** Development Team
**Last Review:** 2026-01-31
**Next Review:** After Phase 1 completion
