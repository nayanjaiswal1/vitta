# Demo Data Seeding Guide

## Quick Start

To create comprehensive demo data for testing and demonstration:

```bash
cd backend
npm run seed:demo
```

## What Gets Created

### 👤 Users
- **Demo User**: `demo@fms.app` / `demo123` (Premium tier)
- **3 Friends**: Alice Johnson, Bob Smith, Charlie Brown
- All users are marked as demo accounts

### 🏦 Accounts (4 total)
- **Primary Checking**: $5,240.50 (Chase Bank)
- **Savings Account**: $12,500.00 (Chase Bank)
- **Credit Card**: -$1,850.75 (American Express)
- **Investment Account**: $25,000.00 (Vanguard)

### 💳 Transactions
- **Current Month**: 15 transactions (income, groceries, rent, utilities, entertainment, etc.)
- **Previous Month**: 10 transactions
- **2 Months Ago**: 5 transactions
- **Total**: ~30 transactions with realistic descriptions and amounts

### 📊 Budgets
- **Current Month**: 7 budget categories
  - Groceries ($400), Restaurants ($300), Transportation ($200)
  - Entertainment ($150), Shopping ($300), Bills & Utilities ($350)
  - Rent ($1,800)
- **Previous Month**: 5 budget categories with spent amounts
- All budgets include allocated, spent, and remaining amounts

### 👥 Groups & Shared Expenses
- **1 Group**: "Weekend Trip to Lake Tahoe"
- **3 Members**: Demo user + 2 friends
- **4 Group Transactions**: Hotel, groceries, gas, dinner ($811 total)

### 💰 Lend/Borrow Records (3 total)
- **Lend**: $200 to Alice (pending, car repair)
- **Borrow**: $150 from Bob (pending, concert tickets)
- **Lend**: $50 to Charlie (completed, dinner split)

### 📈 Investments (4 holdings)
- **AAPL**: 10 shares (17% gain)
- **GOOGL**: 5 shares (5.4% gain)
- **VTI**: 50 shares (7% gain)
- **BTC**: 0.5 Bitcoin (15.6% gain)
- Total portfolio value: ~$25,000

### 🏷️ Tags (6 tags)
- Business, Tax Deductible, Urgent, Personal, Recurring, One-time

## Features You Can Test

After seeding, you can explore:

### 📱 Dashboard
- View total balance across all accounts
- See income vs expenses summary
- Check recent transactions
- View budget progress

### 💵 Transactions Page
- Filter by date range (current, previous months)
- Search and filter transactions
- View categorized spending
- See account-wise transactions

### 📊 Budgets Page
- View current month budget vs actual spending
- Compare with previous month
- See budget health indicators
- Track category-wise spending

### 📈 Analytics Page
- Period-over-period comparisons
- KPI cards (income, expenses, savings rate)
- Monthly trends (6-month view)
- Category breakdown with percentages

### 👥 Groups Page
- View shared expense group
- See group transactions
- Check member contributions
- View settlement status

### 💰 Lend/Borrow Page
- Track pending and completed records
- Filter by lend/borrow type
- View due dates
- Mark as paid

### 📈 Investments Page
- View portfolio holdings
- See current gains/losses
- Track performance by type
- View total portfolio value

## Prerequisites

Before running the seed script:

1. **Database must be running**
   ```bash
   # Check PostgreSQL is running
   psql -U postgres -c "SELECT version();"
   ```

2. **Categories must exist**
   ```bash
   # Seed default categories first
   npm run seed:categories
   ```

3. **Environment variables configured**
   - Ensure `.env` file has correct database credentials
   - Check `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`

## Troubleshooting

### Error: "Cannot find module"
```bash
# Install dependencies
npm install
```

### Error: "Database connection failed"
```bash
# Check database is running
docker ps  # If using Docker
# OR
pg_isready -h localhost -p 5432
```

### Error: "Categories not found"
```bash
# Seed categories first
npm run seed:categories
```

### Reset Demo Data
To re-seed demo data:
```bash
# Delete demo user data (SQL)
DELETE FROM transactions WHERE "userId" IN (SELECT id FROM users WHERE email = 'demo@fms.app');
DELETE FROM budgets WHERE "userId" IN (SELECT id FROM users WHERE email = 'demo@fms.app');
DELETE FROM accounts WHERE "userId" IN (SELECT id FROM users WHERE email = 'demo@fms.app');
DELETE FROM users WHERE email LIKE '%@example.com' OR email = 'demo@fms.app';

# Re-run seed
npm run seed:demo
```

## Other Seeding Scripts

```bash
# Seed default categories (required first)
npm run seed:categories

# Seed audit logs (for activity log page)
npm run seed:audit

# Create admin user
npm run create-admin
```

## Data Characteristics

### Realistic Patterns
- Salary on 1st of month
- Recurring bills (rent, utilities, subscriptions)
- Variable expenses (groceries, restaurants, shopping)
- Multiple payment methods (checking, credit card)
- Mix of essential and discretionary spending

### Budget Health
- Current month: ~65% of budget used (healthy)
- Previous month: ~68% of budget used (healthy)
- Some categories over/under budget (realistic)

### Investment Portfolio
- Diversified across stocks, ETFs, and crypto
- All positions showing gains (bullish portfolio)
- Total value aligned with investment account balance

### Social Features
- Active group with recent transactions
- Mix of pending and completed lend/borrow records
- Connected friends for social features testing

## Security Notes

⚠️ **Important**:
- All demo accounts use password: `demo123`
- Demo users are marked with `isDemo: true` flag
- Demo data should **never** be used in production
- Reset demo data regularly in staging/dev environments

## Next Steps

After seeding:
1. Login as demo user: `demo@fms.app` / `demo123`
2. Explore dashboard and all features
3. Test filtering, searching, and reporting
4. Verify all calculations are correct
5. Check responsive design on mobile

## Support

For issues or questions:
- Check backend logs: `npm run start:dev`
- Review database: `psql -U postgres fms_db`
- Check entity relationships in `backend/src/database/entities/`

---

**Last Updated**: 2026-01-30
**Script**: `backend/src/scripts/seed-comprehensive-demo.ts`
