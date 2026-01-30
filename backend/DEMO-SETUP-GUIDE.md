# 🎯 Demo User Setup Guide

Complete guide to setting up comprehensive demo data for testing and demonstration.

## 🚀 Quick Setup (2 Methods)

### Method 1: Using npm Script (Recommended)

```bash
cd backend

# Step 1: Ensure database permissions
# You may need to run this as database admin
psql -U postgres -d fms_db -c "GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres;"
psql -U postgres -d fms_db -c "GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres;"

# Step 2: Seed categories (required first)
npm run seed:categories

# Step 3: Seed comprehensive demo data
npm run seed:demo
```

### Method 2: Using Alternative Seeder (If permissions issue)

If you encounter database permission issues, use the quick-seed.js script:

```bash
cd backend

# Seed categories using quick-seed
node quick-seed.js

# Then run comprehensive demo seeder
npm run seed:demo
```

## 📦 What You'll Get

### Complete Demo Environment

#### 👤 **Demo User Account**
- Email: `demo@fms.app`
- Password: `demo123`
- Tier: Premium (all features unlocked)
- Status: Active, Email Verified

#### 👥 **3 Demo Friends**
- Alice Johnson (`alice.johnson@example.com`)
- Bob Smith (`bob.smith@example.com`)
- Charlie Brown (`charlie.brown@example.com`)
- All connected and active

#### 🏦 **4 Bank Accounts**
```
Primary Checking (Chase)     : $5,240.50
Savings Account (Chase)      : $12,500.00
Credit Card (Amex)           : -$1,850.75
Investment Account (Vanguard): $25,000.00
Total Net Worth: $40,889.75
```

#### 💳 **30 Transactions**
- **Current Month**: 15 transactions
  - Salary: $5,500
  - Freelance: $1,200
  - Rent: $1,800
  - Groceries: $248.77
  - Restaurants: $100
  - Shopping: $234.99
  - Utilities: $204.99
  - Transportation: $80.20
  - Entertainment: $43.99

- **Previous Month**: 10 transactions
- **2 Months Ago**: 5 transactions

#### 📊 **Budgets (2 Months)**

**Current Month:**
| Category | Allocated | Spent | Remaining | Health |
|----------|-----------|-------|-----------|--------|
| Groceries | $400 | $248.77 | $151.23 | 🟢 62% |
| Restaurants | $300 | $100 | $200 | 🟢 33% |
| Transportation | $200 | $80.20 | $119.80 | 🟢 40% |
| Entertainment | $150 | $43.99 | $106.01 | 🟢 29% |
| Shopping | $300 | $234.99 | $65.01 | 🟡 78% |
| Bills & Utilities | $350 | $204.99 | $145.01 | 🟢 59% |
| Rent | $1,800 | $1,800 | $0 | 🟡 100% |

**Previous Month:** Similar structure with completed spending

#### 👥 **Shared Expense Group**
- **Group Name**: "Weekend Trip to Lake Tahoe"
- **Members**: 3 (Demo User + 2 friends)
- **Transactions**: 4 items totaling $811
  - Hotel Booking: $450 (paid by Demo User)
  - Groceries: $120 (paid by Alice)
  - Gas: $85 (paid by Bob)
  - Dinner: $156 (paid by Demo User)

#### 💰 **Lend/Borrow Records**
```
Lent to Alice     : $200 (pending) - Car repair
Borrowed from Bob : $150 (pending) - Concert tickets
Lent to Charlie   : $50 (completed) - Dinner split
```

#### 📈 **Investment Portfolio**
| Symbol | Name | Qty | Cost | Current | Gain | % |
|--------|------|-----|------|---------|------|---|
| AAPL | Apple Inc. | 10 | $150 | $175.50 | +$255 | +17% |
| GOOGL | Alphabet | 5 | $2,800 | $2,950 | +$750 | +5.4% |
| VTI | Vanguard ETF | 50 | $220 | $235.50 | +$775 | +7% |
| BTC | Bitcoin | 0.5 | $45K | $52K | +$3,500 | +15.6% |

**Portfolio Summary:**
- Total Value: $25,280
- Total Cost: $19,750
- Total Gain: $5,530
- Gain %: +28%

#### 🏷️ **Tags**
- Business
- Tax Deductible
- Urgent
- Personal
- Recurring
- One-time

## 🧪 Testing Scenarios

### Dashboard Testing
✅ View total net worth across all accounts
✅ Income vs expenses for current month
✅ Recent transaction history
✅ Budget progress indicators
✅ Quick stats and trends

### Transaction Management
✅ Filter by date range (current, previous, custom)
✅ Search transactions by description
✅ Filter by category and account
✅ View transaction details
✅ Edit and delete transactions
✅ Add new transactions

### Budget Tracking
✅ View current month budget
✅ Compare with previous month
✅ See over/under budget categories
✅ Track spending patterns
✅ Budget health indicators
✅ Category-wise breakdown

### Analytics & Reports
✅ Period-over-period comparison
✅ Income vs expenses trend
✅ Category spending analysis
✅ Monthly trend charts
✅ KPI cards with trends
✅ Savings rate calculation

### Social Features
✅ View shared expense groups
✅ See group transactions
✅ Check member contributions
✅ Settlement calculations
✅ Add new group expenses

### Lend/Borrow Management
✅ View pending obligations
✅ Track completed transactions
✅ Filter by lend/borrow type
✅ Due date tracking
✅ Mark as paid functionality

### Investment Tracking
✅ Portfolio overview
✅ Individual holdings details
✅ Gain/loss calculations
✅ Performance by asset type
✅ Total portfolio value

## 🎨 UI/UX Testing Checklist

### Responsive Design
- [ ] Mobile view (320px - 768px)
- [ ] Tablet view (768px - 1024px)
- [ ] Desktop view (1024px+)
- [ ] Navigation works on all devices
- [ ] Tables are scrollable on mobile

### Data Visualization
- [ ] Charts render correctly
- [ ] Colors are consistent
- [ ] Icons display properly
- [ ] Progress bars animate
- [ ] Tooltips work

### Performance
- [ ] Page loads in < 2 seconds
- [ ] Filters respond instantly
- [ ] Search is fast
- [ ] No layout shifts
- [ ] Smooth animations

### Accessibility
- [ ] Keyboard navigation works
- [ ] Screen reader friendly
- [ ] Color contrast meets WCAG
- [ ] Focus indicators visible
- [ ] ARIA labels present

## 🔧 Troubleshooting

### Issue: "Permission denied for table"

**Solution 1: Grant Permissions**
```bash
psql -U postgres -d fms_db
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres;
\q
```

**Solution 2: Use Alternative Seeder**
```bash
# Use quick-seed.js which has simpler permissions
node backend/quick-seed.js
```

### Issue: "Categories not found"

**Solution:**
```bash
# Seed categories first
cd backend
npm run seed:categories
# OR
node quick-seed.js
```

### Issue: "Database connection failed"

**Solution:**
```bash
# Check PostgreSQL is running
docker ps  # If using Docker
# OR
pg_isready -h localhost -p 5432

# Check credentials in .env file
cat backend/.env | grep DATABASE
```

### Issue: "Demo user already exists"

**Solution:**
```bash
# The seeder handles this automatically with ON CONFLICT
# It will update existing demo user instead of failing
# Or manually delete:
psql -U postgres -d fms_db
DELETE FROM users WHERE email = 'demo@fms.app';
\q
```

## 🔄 Resetting Demo Data

To completely reset and re-seed demo data:

```bash
# Method 1: SQL Script
psql -U postgres -d fms_db << EOF
-- Delete in reverse order to respect foreign keys
DELETE FROM audit_logs WHERE "userId" IN (SELECT id FROM users WHERE "isDemo" = true);
DELETE FROM investments WHERE "userId" IN (SELECT id FROM users WHERE "isDemo" = true);
DELETE FROM lend_borrow WHERE "userId" IN (SELECT id FROM users WHERE "isDemo" = true);
DELETE FROM group_transactions WHERE "groupId" IN (SELECT id FROM groups WHERE "createdBy" IN (SELECT id FROM users WHERE "isDemo" = true));
DELETE FROM group_members WHERE "userId" IN (SELECT id FROM users WHERE "isDemo" = true);
DELETE FROM groups WHERE "createdBy" IN (SELECT id FROM users WHERE "isDemo" = true);
DELETE FROM budgets WHERE "userId" IN (SELECT id FROM users WHERE "isDemo" = true);
DELETE FROM transactions WHERE "userId" IN (SELECT id FROM users WHERE "isDemo" = true);
DELETE FROM accounts WHERE "userId" IN (SELECT id FROM users WHERE "isDemo" = true);
DELETE FROM user_connections WHERE "userId" IN (SELECT id FROM users WHERE "isDemo" = true);
DELETE FROM users WHERE "isDemo" = true;
EOF

# Method 2: Re-seed (it will update existing data)
npm run seed:demo
```

## 📝 Notes

### Data Realism
- All amounts are realistic for a middle-income user
- Transaction descriptions match real-world patterns
- Budget allocations follow 50/30/20 rule loosely
- Investment portfolio shows diversification
- Group expenses reflect typical shared costs

### Demo Mode Features
- All demo users have `isDemo: true` flag
- Demo data is clearly identifiable
- Can be filtered out in production
- Safe to delete without affecting real users

### Security
- Demo password is intentionally simple: `demo123`
- Never use demo credentials in production
- Demo users should be disabled in production
- Regular cleanup recommended in staging

## 🎯 Next Steps

After seeding:
1. Login as demo user
2. Explore all features systematically
3. Test edge cases and error handling
4. Verify calculations are correct
5. Check responsive behavior
6. Test all CRUD operations
7. Verify real-time updates
8. Test filters and searches

## 📞 Support

For issues:
- Check backend logs: `npm run start:dev`
- Review database: `psql -U postgres fms_db`
- Check seed script: `backend/src/scripts/seed-comprehensive-demo.ts`
- Verify categories exist: `SELECT COUNT(*) FROM categories;`

---

**Script Location**: `backend/src/scripts/seed-comprehensive-demo.ts`
**Documentation**: `backend/SEEDING.md`
**Last Updated**: 2026-01-30
