# AI-Based FMS Mobile App Specification

## 1. Project Overview

- **Project Name**: FMS Mobile
- **Type**: React Native Mobile Application (iOS/Android)
- **Core Functionality**: Personal finance management with smart transaction detection, group expenses, and spending analytics
- **Target Users**: Individuals managing personal finances, shared expenses with friends/family

## 2. Technology Stack

- **Framework**: React Native with Expo
- **Language**: TypeScript
- **Navigation**: React Navigation 6 (Bottom Tabs + Stack)
- **State Management**: Zustand + TanStack Query
- **UI Components**: React Native Paper (Material Design 3)
- **HTTP Client**: Axios
- **Storage**: AsyncStorage (offline cache)
- **Charts**: react-native-chart-kit

## 3. Screen Structure

### Bottom Tab Navigation
1. **Dashboard** - Overview, quick stats, recent transactions
2. **Transactions** - List with smart actions
3. **Accounts** - Account management
4. **Budget** - Budget tracking
5. **More** - Groups, Lend/Borrow, Settings

### Stack Screens

#### Dashboard
- HomeScreen - Summary cards, spending graph, recent activity

#### Transactions
- TransactionListScreen - All transactions with filters
- TransactionDetailScreen - Single transaction details
- AddTransactionScreen - Manual add with category selection

#### Accounts
- AccountListScreen - All accounts with balances
- AccountDetailScreen - Account transactions, stats
- AddAccountScreen - Manual account creation
- AutoAccountScreen - Auto-create from message

#### Budget
- BudgetListScreen - All budgets
- BudgetDetailScreen - Progress, category breakdown
- AddBudgetScreen - Create budget

#### More (Stack)
- GroupExpenseScreen - Splitwise-style groups
- GroupDetailScreen - Group members, expenses
- AddGroupExpenseScreen - Create shared expense
- LendBorrowScreen - One-to-one transactions
- AddLendBorrowScreen - Create lend/borrow
- AnalyticsScreen - Spending breakdown by category/merchant
- SettingsScreen - App settings

## 4. Key Features

### 4.1 Transaction List with Smart Actions
- Pull-to-refresh transaction list
- Filter by date, category, account, type
- Quick action icons on each transaction:
  - 💰 Convert to Group Expense
  - 👤 Convert to Lend/Borrow
  - 📝 Edit
  - 🗑️ Delete
- Auto-detect context from transaction (merchant name, amount)

### 4.2 Account Management
**Manual Creation:**
- Select account type (bank, wallet, cash, card, investment)
- Enter name, initial balance, currency
- Optional: account number, bank name

**Auto Creation:**
- Text input for natural language
- AI parses: "Add my Chase account with $5000"
- Creates account with extracted details

### 4.3 Auto Transaction Detection
- When viewing a transaction from merchant:
  - Auto-suggest category based on merchant
  - One-tap to create group expense from transaction
  - One-tap to create lend/borrow (for personal loans)
- Merchant mapping:
  - Store merchant → category associations
  - Remember user's preferred categories per merchant

### 4.4 Multi-Product Transaction Handling
- When transaction has multiple items:
  - Show breakdown: Product 1 - $X (Category A), Product 2 - $Y (Category B)
  - Allow individual categorization
  - Manual split entry

### 4.5 Group Expenses (Splitwise-style)
- Create groups with members
- Add expenses with split options:
  - Equal split
  - Exact amounts
  - Percentages
- Track who owes whom
- Settlement suggestions

### 4.6 Lend/Borrow (One-to-One)
- Track loans between users
- Mark as repaid
- History with each person

### 4.7 Spending Breakdown/Analytics
- Pie chart: spending by category
- Bar chart: spending by merchant
- Monthly comparison
- Top merchants list
- Category trends

## 5. Data Models (Mobile)

### Transaction
```typescript
interface Transaction {
  id: string;
  amount: number;
  type: 'income' | 'expense' | 'transfer' | 'lend' | 'borrow' | 'group';
  category?: Category;
  account: Account;
  merchant?: string;
  description?: string;
  date: string;
  items?: TransactionItem[];
  groupExpenseId?: string;
  lendBorrowId?: string;
}

interface TransactionItem {
  id: string;
  name: string;
  amount: number;
  category?: Category;
}
```

### Account
```typescript
interface Account {
  id: string;
  name: string;
  type: 'bank' | 'wallet' | 'cash' | 'card' | 'investment';
  balance: number;
  currency: string;
  accountNumber?: string;
  bankName?: string;
  isAutoCreated?: boolean;
}
```

### Group Expense
```typescript
interface Group {
  id: string;
  name: string;
  members: GroupMember[];
  expenses: GroupExpense[];
  createdAt: string;
}

interface GroupExpense {
  id: string;
  description: string;
  amount: number;
  paidBy: string;
  splits: ExpenseSplit[];
  date: string;
}
```

### Lend/Borrow
```typescript
interface LendBorrow {
  id: string;
  personName: string;
  amount: number;
  type: 'lend' | 'borrow';
  status: 'pending' | 'repaid';
  relatedTransactionId?: string;
  date: string;
}
```

## 6. API Integration

### Base URL
- Development: `http://localhost:3000/api`
- Production: Configure via environment

### Key Endpoints
- `GET/POST/PATCH/DELETE /transactions`
- `GET/POST/PATCH/DELETE /accounts`
- `GET/POST/PATCH/DELETE /budgets`
- `GET/POST /groups`, `/shared-expenses`
- `GET/POST /lend-borrow`
- `GET /analytics/spending-breakdown`
- `POST /ai/categorize` - Auto-categorization
- `POST /ai/parse-message` - Parse natural language

## 7. UI/UX Guidelines

### Color Scheme
- Primary: #2563EB (Blue)
- Secondary: #10B981 (Green - income)
- Danger: #EF4444 (Red - expense)
- Background: #F8FAFC
- Surface: #FFFFFF
- Text Primary: #1E293B
- Text Secondary: #64748B

### Component Style
- Cards with subtle shadows
- Rounded corners (12px)
- Consistent spacing (8px base)
- Bottom sheet for quick actions
- FAB for primary actions

### Interaction Patterns
- Swipe actions on list items
- Pull-to-refresh
- Infinite scroll pagination
- Skeleton loaders
- Error boundaries with retry
