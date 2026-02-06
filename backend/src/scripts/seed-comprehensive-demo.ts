import { resolve } from 'path';
import dataSource from '../config/database.config';
import * as bcrypt from 'bcryptjs';

// Load environment variables
require('dotenv').config({ path: resolve(__dirname, '../../.env') });

/**
 * Comprehensive Demo Data Seeder
 *
 * Creates realistic demo data for the demo user including:
 * - Demo user and friends
 * - Accounts (checking, savings, credit card, investment)
 * - Transactions (current month, previous months, various categories)
 * - Budgets (current and previous months)
 * - Groups and shared expenses
 * - Lend/Borrow records
 * - Investments
 * - Tags
 */

async function seedComprehensiveDemo() {
  try {
    console.log('🚀 Starting comprehensive demo data seed...\n');
    console.log('Connecting to database...');
    await dataSource.initialize();
    console.log('✅ Database connection established\n');

    // ==================== 1. CREATE DEMO USER ====================
    console.log('👤 Creating demo user...');
    const hashedPassword = await bcrypt.hash('demo123', 10);

    await dataSource.query(
      `INSERT INTO users (email, password, "firstName", "lastName", "isDemo", "isActive", "emailVerified", role, "subscriptionTier", currency, language, region, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW())
       ON CONFLICT (email) DO UPDATE SET
         "isDemo" = true,
         "subscriptionTier" = 'premium',
         "emailVerified" = true,
         "isActive" = true`,
      [
        'demo@fms.app',
        hashedPassword,
        'Demo',
        'User',
        true,
        true,
        true,
        'user',
        'premium',
        'USD',
        'en',
        'US',
      ],
    );

    const demoUserResult = await dataSource.query(
      `SELECT id FROM users WHERE email = 'demo@fms.app'`,
    );
    const demoUserId = demoUserResult[0].id;
    console.log(`✅ Demo user created/updated (ID: ${demoUserId})\n`);

    // ==================== 2. CREATE DEMO FRIENDS ====================
    console.log('👥 Creating demo friends...');
    const friendsData = [
      { email: 'alice.johnson@example.com', firstName: 'Alice', lastName: 'Johnson' },
      { email: 'bob.smith@example.com', firstName: 'Bob', lastName: 'Smith' },
      { email: 'charlie.brown@example.com', firstName: 'Charlie', lastName: 'Brown' },
    ];

    const friendIds: number[] = [];
    for (const friend of friendsData) {
      await dataSource.query(
        `INSERT INTO users (email, password, "firstName", "lastName", "isDemo", "isActive", "emailVerified", role, "subscriptionTier", currency, "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, true, true, true, 'user', 'free', 'USD', NOW(), NOW())
         ON CONFLICT (email) DO UPDATE SET "isDemo" = true`,
        [friend.email, hashedPassword, friend.firstName, friend.lastName],
      );

      const friendResult = await dataSource.query(`SELECT id FROM users WHERE email = $1`, [
        friend.email,
      ]);
      friendIds.push(friendResult[0].id);

      // Create bidirectional connection
      await dataSource.query(
        `INSERT INTO user_connections (status, "userId", "connectedUserId", "createdAt", "updatedAt")
         VALUES ('accepted', $1, $2, NOW(), NOW())
         ON CONFLICT DO NOTHING`,
        [demoUserId, friendResult[0].id],
      );
      await dataSource.query(
        `INSERT INTO user_connections (status, "userId", "connectedUserId", "createdAt", "updatedAt")
         VALUES ('accepted', $1, $2, NOW(), NOW())
         ON CONFLICT DO NOTHING`,
        [friendResult[0].id, demoUserId],
      );

      console.log(`✅ Created friend: ${friend.firstName} ${friend.lastName}`);
    }
    console.log('');

    // ==================== 3. CREATE ACCOUNTS ====================
    console.log('🏦 Creating accounts...');
    const accountsData = [
      {
        name: 'Primary Checking',
        type: 'checking',
        balance: 5240.5,
        institution: 'Chase Bank',
        accountNumber: '****1234',
      },
      {
        name: 'Savings Account',
        type: 'savings',
        balance: 12500.0,
        institution: 'Chase Bank',
        accountNumber: '****5678',
      },
      {
        name: 'Credit Card',
        type: 'credit_card',
        balance: -1850.75,
        institution: 'American Express',
        accountNumber: '****9012',
      },
      {
        name: 'Investment Account',
        type: 'investment',
        balance: 25000.0,
        institution: 'Vanguard',
        accountNumber: '****3456',
      },
    ];

    const accountIds: number[] = [];
    for (const account of accountsData) {
      const result = await dataSource.query(
        `INSERT INTO accounts (name, type, balance, institution, "accountNumber", "userId", "isActive", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, true, NOW(), NOW())
         RETURNING id`,
        [
          account.name,
          account.type,
          account.balance,
          account.institution,
          account.accountNumber,
          demoUserId,
        ],
      );
      accountIds.push(result[0].id);
      console.log(`✅ Created account: ${account.name} ($${account.balance})`);
    }
    console.log('');

    // ==================== 4. GET CATEGORIES ====================
    console.log('📂 Fetching categories...');
    const categoriesResult = await dataSource.query(
      `SELECT id, name, type FROM categories WHERE "isDefault" = true`,
    );
    const categories = categoriesResult.reduce((acc: any, cat: any) => {
      if (!acc[cat.type]) acc[cat.type] = [];
      acc[cat.type].push(cat);
      return acc;
    }, {});
    console.log(`✅ Found ${categoriesResult.length} categories\n`);

    // ==================== 5. CREATE TAGS ====================
    console.log('🏷️ Creating tags...');
    const tagsData = ['Business', 'Tax Deductible', 'Urgent', 'Personal', 'Recurring', 'One-time'];
    const tagIds: number[] = [];

    for (const tagName of tagsData) {
      const result = await dataSource.query(
        `INSERT INTO tags (name, color, "userId", "usageCount", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, 0, NOW(), NOW())
         ON CONFLICT (name, "userId") DO UPDATE SET "updatedAt" = NOW()
         RETURNING id`,
        [tagName, '#' + Math.floor(Math.random() * 16777215).toString(16), demoUserId],
      );
      tagIds.push(result[0].id);
      console.log(`✅ Created tag: ${tagName}`);
    }
    console.log('');

    // ==================== 6. CREATE TRANSACTIONS ====================
    console.log('💳 Creating transactions...');

    // Helper to get random category
    const getRandomCategory = (type: 'income' | 'expense') => {
      const cats = categories[type] || [];
      return cats[Math.floor(Math.random() * cats.length)];
    };

    // Helper to get date
    const getDate = (monthsAgo: number, day: number) => {
      const date = new Date();
      date.setMonth(date.getMonth() - monthsAgo);
      date.setDate(day);
      return date.toISOString().split('T')[0];
    };

    // Current Month Transactions
    const currentMonthTransactions = [
      // Income
      {
        date: getDate(0, 1),
        type: 'income',
        description: 'Monthly Salary',
        amount: 5500,
        category: categories.income.find((c: any) => c.name === 'Salary'),
        account: accountIds[0],
      },
      {
        date: getDate(0, 15),
        type: 'income',
        description: 'Freelance Project Payment',
        amount: 1200,
        category: categories.income.find((c: any) => c.name === 'Freelance'),
        account: accountIds[0],
      },

      // Expenses - Regular
      {
        date: getDate(0, 2),
        type: 'expense',
        description: 'Rent Payment',
        amount: 1800,
        category: categories.expense.find((c: any) => c.name === 'Rent'),
        account: accountIds[0],
      },
      {
        date: getDate(0, 5),
        type: 'expense',
        description: 'Grocery Shopping - Whole Foods',
        amount: 156.32,
        category: categories.expense.find((c: any) => c.name === 'Groceries'),
        account: accountIds[0],
      },
      {
        date: getDate(0, 7),
        type: 'expense',
        description: 'Gas Station',
        amount: 45.0,
        category: categories.expense.find((c: any) => c.name === 'Fuel'),
        account: accountIds[2],
      },
      {
        date: getDate(0, 8),
        type: 'expense',
        description: 'Dinner at Italian Restaurant',
        amount: 87.5,
        category: categories.expense.find((c: any) => c.name === 'Restaurants'),
        account: accountIds[2],
      },
      {
        date: getDate(0, 10),
        type: 'expense',
        description: 'Electric Bill',
        amount: 125.0,
        category: categories.expense.find((c: any) => c.name === 'Electricity'),
        account: accountIds[0],
      },
      {
        date: getDate(0, 12),
        type: 'expense',
        description: 'Netflix Subscription',
        amount: 15.99,
        category: categories.expense.find((c: any) => c.name === 'Entertainment'),
        account: accountIds[2],
      },
      {
        date: getDate(0, 14),
        type: 'expense',
        description: 'Grocery Shopping - Trader Joes',
        amount: 92.45,
        category: categories.expense.find((c: any) => c.name === 'Groceries'),
        account: accountIds[0],
      },
      {
        date: getDate(0, 16),
        type: 'expense',
        description: 'Coffee Shop',
        amount: 12.5,
        category: categories.expense.find((c: any) => c.name === 'Restaurants'),
        account: accountIds[2],
      },
      {
        date: getDate(0, 18),
        type: 'expense',
        description: 'Amazon Shopping',
        amount: 234.99,
        category: categories.expense.find((c: any) => c.name === 'Shopping'),
        account: accountIds[2],
      },
      {
        date: getDate(0, 20),
        type: 'expense',
        description: 'Gym Membership',
        amount: 59.99,
        category: categories.expense.find((c: any) => c.name === 'Healthcare'),
        account: accountIds[0],
      },
      {
        date: getDate(0, 22),
        type: 'expense',
        description: 'Internet Bill',
        amount: 79.99,
        category: categories.expense.find((c: any) => c.name === 'Internet'),
        account: accountIds[0],
      },
      {
        date: getDate(0, 24),
        type: 'expense',
        description: 'Uber Rides',
        amount: 35.2,
        category: categories.expense.find((c: any) => c.name === 'Transportation'),
        account: accountIds[2],
      },
      {
        date: getDate(0, 26),
        type: 'expense',
        description: 'Movie Tickets',
        amount: 28.0,
        category: categories.expense.find((c: any) => c.name === 'Entertainment'),
        account: accountIds[2],
      },
    ];

    // Previous Month Transactions
    const previousMonthTransactions = [
      {
        date: getDate(1, 1),
        type: 'income',
        description: 'Monthly Salary',
        amount: 5500,
        category: categories.income.find((c: any) => c.name === 'Salary'),
        account: accountIds[0],
      },
      {
        date: getDate(1, 2),
        type: 'expense',
        description: 'Rent Payment',
        amount: 1800,
        category: categories.expense.find((c: any) => c.name === 'Rent'),
        account: accountIds[0],
      },
      {
        date: getDate(1, 5),
        type: 'expense',
        description: 'Grocery Shopping',
        amount: 178.9,
        category: categories.expense.find((c: any) => c.name === 'Groceries'),
        account: accountIds[0],
      },
      {
        date: getDate(1, 10),
        type: 'expense',
        description: 'Electric Bill',
        amount: 132.5,
        category: categories.expense.find((c: any) => c.name === 'Electricity'),
        account: accountIds[0],
      },
      {
        date: getDate(1, 12),
        type: 'expense',
        description: 'Dining Out',
        amount: 95.0,
        category: categories.expense.find((c: any) => c.name === 'Restaurants'),
        account: accountIds[2],
      },
      {
        date: getDate(1, 15),
        type: 'income',
        description: 'Freelance Work',
        amount: 800,
        category: categories.income.find((c: any) => c.name === 'Freelance'),
        account: accountIds[0],
      },
      {
        date: getDate(1, 18),
        type: 'expense',
        description: 'Shopping',
        amount: 156.3,
        category: categories.expense.find((c: any) => c.name === 'Shopping'),
        account: accountIds[2],
      },
      {
        date: getDate(1, 20),
        type: 'expense',
        description: 'Gas',
        amount: 52.0,
        category: categories.expense.find((c: any) => c.name === 'Fuel'),
        account: accountIds[2],
      },
      {
        date: getDate(1, 22),
        type: 'expense',
        description: 'Internet Bill',
        amount: 79.99,
        category: categories.expense.find((c: any) => c.name === 'Internet'),
        account: accountIds[0],
      },
      {
        date: getDate(1, 25),
        type: 'expense',
        description: 'Healthcare',
        amount: 45.0,
        category: categories.expense.find((c: any) => c.name === 'Healthcare'),
        account: accountIds[0],
      },
    ];

    // 2 Months Ago
    const twoMonthsAgoTransactions = [
      {
        date: getDate(2, 1),
        type: 'income',
        description: 'Monthly Salary',
        amount: 5500,
        category: categories.income.find((c: any) => c.name === 'Salary'),
        account: accountIds[0],
      },
      {
        date: getDate(2, 2),
        type: 'expense',
        description: 'Rent Payment',
        amount: 1800,
        category: categories.expense.find((c: any) => c.name === 'Rent'),
        account: accountIds[0],
      },
      {
        date: getDate(2, 8),
        type: 'expense',
        description: 'Groceries',
        amount: 165.45,
        category: categories.expense.find((c: any) => c.name === 'Groceries'),
        account: accountIds[0],
      },
      {
        date: getDate(2, 15),
        type: 'expense',
        description: 'Utilities',
        amount: 145.0,
        category: categories.expense.find((c: any) => c.name === 'Bills & Utilities'),
        account: accountIds[0],
      },
      {
        date: getDate(2, 20),
        type: 'expense',
        description: 'Entertainment',
        amount: 78.5,
        category: categories.expense.find((c: any) => c.name === 'Entertainment'),
        account: accountIds[2],
      },
    ];

    const allTransactions = [
      ...currentMonthTransactions,
      ...previousMonthTransactions,
      ...twoMonthsAgoTransactions,
    ];

    let transactionCount = 0;
    for (const txn of allTransactions) {
      await dataSource.query(
        `INSERT INTO transactions (
          date, type, description, amount, "categoryId", "accountId", "userId",
          status, "isRecurring", "createdAt", "updatedAt"
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'completed', false, NOW(), NOW())`,
        [
          txn.date,
          txn.type,
          txn.description,
          txn.amount,
          txn.category?.id,
          txn.account,
          demoUserId,
        ],
      );
      transactionCount++;
    }
    console.log(`✅ Created ${transactionCount} transactions\n`);

    // ==================== 7. CREATE BUDGETS ====================
    console.log('📊 Creating budgets...');

    // Current Month Budget
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
    const budgetCategories = [
      {
        category: categories.expense.find((c: any) => c.name === 'Groceries'),
        allocated: 400,
        spent: 248.77,
      },
      {
        category: categories.expense.find((c: any) => c.name === 'Restaurants'),
        allocated: 300,
        spent: 100,
      },
      {
        category: categories.expense.find((c: any) => c.name === 'Transportation'),
        allocated: 200,
        spent: 80.2,
      },
      {
        category: categories.expense.find((c: any) => c.name === 'Entertainment'),
        allocated: 150,
        spent: 43.99,
      },
      {
        category: categories.expense.find((c: any) => c.name === 'Shopping'),
        allocated: 300,
        spent: 234.99,
      },
      {
        category: categories.expense.find((c: any) => c.name === 'Bills & Utilities'),
        allocated: 350,
        spent: 204.99,
      },
      {
        category: categories.expense.find((c: any) => c.name === 'Rent'),
        allocated: 1800,
        spent: 1800,
      },
    ];

    for (const budget of budgetCategories) {
      await dataSource.query(
        `INSERT INTO budgets (
          month, "categoryId", allocated, spent, remaining, "userId",
          "createdAt", "updatedAt"
        )
         VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
         ON CONFLICT (month, "categoryId", "userId") DO UPDATE SET
           allocated = EXCLUDED.allocated,
           spent = EXCLUDED.spent,
           remaining = EXCLUDED.remaining`,
        [
          currentMonth,
          budget.category?.id,
          budget.allocated,
          budget.spent,
          budget.allocated - budget.spent,
          demoUserId,
        ],
      );
    }
    console.log(`✅ Created budget for ${currentMonth}`);

    // Previous Month Budget
    const previousMonth = new Date();
    previousMonth.setMonth(previousMonth.getMonth() - 1);
    const prevMonthStr = previousMonth.toISOString().slice(0, 7);

    const prevBudgetCategories = [
      {
        category: categories.expense.find((c: any) => c.name === 'Groceries'),
        allocated: 400,
        spent: 178.9,
      },
      {
        category: categories.expense.find((c: any) => c.name === 'Restaurants'),
        allocated: 300,
        spent: 95,
      },
      {
        category: categories.expense.find((c: any) => c.name === 'Shopping'),
        allocated: 300,
        spent: 156.3,
      },
      {
        category: categories.expense.find((c: any) => c.name === 'Bills & Utilities'),
        allocated: 350,
        spent: 212.49,
      },
      {
        category: categories.expense.find((c: any) => c.name === 'Rent'),
        allocated: 1800,
        spent: 1800,
      },
    ];

    for (const budget of prevBudgetCategories) {
      await dataSource.query(
        `INSERT INTO budgets (
          month, "categoryId", allocated, spent, remaining, "userId",
          "createdAt", "updatedAt"
        )
         VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())`,
        [
          prevMonthStr,
          budget.category?.id,
          budget.allocated,
          budget.spent,
          budget.allocated - budget.spent,
          demoUserId,
        ],
      );
    }
    console.log(`✅ Created budget for ${prevMonthStr}\n`);

    // ==================== 8. CREATE GROUPS ====================
    console.log('👥 Creating groups and shared expenses...');

    const groupResult = await dataSource.query(
      `INSERT INTO groups (
        name, description, "createdBy", "currencyCode",
        "createdAt", "updatedAt"
      )
       VALUES ($1, $2, $3, 'USD', NOW(), NOW())
       RETURNING id`,
      ['Weekend Trip to Lake Tahoe', 'Shared expenses for our weekend getaway', demoUserId],
    );
    const groupId = groupResult[0].id;
    console.log(`✅ Created group: Weekend Trip to Lake Tahoe`);

    // Add members to group
    await dataSource.query(
      `INSERT INTO group_members ("groupId", "userId", role, status, "createdAt", "updatedAt")
       VALUES
         ($1, $2, 'admin', 'active', NOW(), NOW()),
         ($1, $3, 'member', 'active', NOW(), NOW()),
         ($1, $4, 'member', 'active', NOW(), NOW())`,
      [groupId, demoUserId, friendIds[0], friendIds[1]],
    );
    console.log(`✅ Added 3 members to group`);

    // Add group transactions
    const groupTransactions = [
      { description: 'Hotel Booking', amount: 450, paidBy: demoUserId, date: getDate(0, 10) },
      {
        description: 'Groceries for Trip',
        amount: 120,
        paidBy: friendIds[0],
        date: getDate(0, 11),
      },
      { description: 'Gas for Road Trip', amount: 85, paidBy: friendIds[1], date: getDate(0, 11) },
      {
        description: 'Dinner at Restaurant',
        amount: 156,
        paidBy: demoUserId,
        date: getDate(0, 12),
      },
    ];

    for (const txn of groupTransactions) {
      await dataSource.query(
        `INSERT INTO group_transactions (
          "groupId", description, amount, "paidBy", date,
          "createdAt", "updatedAt"
        )
         VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
        [groupId, txn.description, txn.amount, txn.paidBy, txn.date],
      );
    }
    console.log(`✅ Created ${groupTransactions.length} group transactions\n`);

    // ==================== 9. CREATE LEND/BORROW RECORDS ====================
    console.log('💰 Creating lend/borrow records...');

    const lendBorrowRecords = [
      {
        type: 'lend',
        amount: 200,
        description: 'Lent money for car repair',
        counterparty: friendIds[0],
        status: 'pending',
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      },
      {
        type: 'borrow',
        amount: 150,
        description: 'Borrowed for concert tickets',
        counterparty: friendIds[1],
        status: 'pending',
        dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      },
      {
        type: 'lend',
        amount: 50,
        description: 'Dinner split',
        counterparty: friendIds[2],
        status: 'completed',
        dueDate: getDate(0, 15),
      },
    ];

    for (const record of lendBorrowRecords) {
      await dataSource.query(
        `INSERT INTO lend_borrow (
          type, amount, description, "counterpartyId", status, "dueDate",
          "userId", "createdAt", "updatedAt"
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())`,
        [
          record.type,
          record.amount,
          record.description,
          record.counterparty,
          record.status,
          record.dueDate,
          demoUserId,
        ],
      );
      console.log(`✅ Created ${record.type}: $${record.amount} - ${record.description}`);
    }
    console.log('');

    // ==================== 10. CREATE INVESTMENTS ====================
    console.log('📈 Creating investments...');

    const investments = [
      {
        symbol: 'AAPL',
        name: 'Apple Inc.',
        quantity: 10,
        purchasePrice: 150.0,
        currentPrice: 175.5,
        type: 'stock',
      },
      {
        symbol: 'GOOGL',
        name: 'Alphabet Inc.',
        quantity: 5,
        purchasePrice: 2800.0,
        currentPrice: 2950.0,
        type: 'stock',
      },
      {
        symbol: 'VTI',
        name: 'Vanguard Total Market ETF',
        quantity: 50,
        purchasePrice: 220.0,
        currentPrice: 235.5,
        type: 'etf',
      },
      {
        symbol: 'BTC',
        name: 'Bitcoin',
        quantity: 0.5,
        purchasePrice: 45000.0,
        currentPrice: 52000.0,
        type: 'crypto',
      },
    ];

    for (const inv of investments) {
      const currentValue = inv.quantity * inv.currentPrice;
      const totalCost = inv.quantity * inv.purchasePrice;
      const gain = currentValue - totalCost;
      const gainPercentage = ((gain / totalCost) * 100).toFixed(2);

      await dataSource.query(
        `INSERT INTO investments (
          symbol, name, quantity, "purchasePrice", "currentPrice", "currentValue",
          "totalCost", gain, "gainPercentage", type, "accountId", "userId",
          "purchaseDate", "createdAt", "updatedAt"
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW(), NOW())`,
        [
          inv.symbol,
          inv.name,
          inv.quantity,
          inv.purchasePrice,
          inv.currentPrice,
          currentValue,
          totalCost,
          gain,
          gainPercentage,
          inv.type,
          accountIds[3],
          demoUserId,
          getDate(3, 1),
        ],
      );
      console.log(`✅ Created investment: ${inv.symbol} (${gainPercentage}% gain)`);
    }
    console.log('');

    // ==================== SUMMARY ====================
    console.log('==========================================');
    console.log('✅ COMPREHENSIVE DEMO DATA SEED COMPLETE!');
    console.log('==========================================\n');

    console.log('📋 Summary:');
    console.log(`   Demo User: demo@fms.app (password: demo123)`);
    console.log(`   Friends: ${friendsData.length}`);
    console.log(`   Accounts: ${accountsData.length}`);
    console.log(`   Tags: ${tagsData.length}`);
    console.log(`   Transactions: ${transactionCount}`);
    console.log(`   Budgets: 2 months (current + previous)`);
    console.log(`   Groups: 1 with ${groupTransactions.length} transactions`);
    console.log(`   Lend/Borrow: ${lendBorrowRecords.length} records`);
    console.log(`   Investments: ${investments.length} holdings`);
    console.log('');

    console.log('🎯 What to explore:');
    console.log('   • Dashboard - Overview of financial health');
    console.log('   • Transactions - Current and historical data');
    console.log('   • Budgets - Track spending vs allocated amounts');
    console.log('   • Analytics - Compare current vs previous month');
    console.log('   • Groups - View shared expenses');
    console.log('   • Lend/Borrow - Track money owed/borrowed');
    console.log('   • Investments - Portfolio performance');
    console.log('');
  } catch (error) {
    console.error('❌ Error seeding demo data:', error);
    process.exit(1);
  } finally {
    await dataSource.destroy();
  }
}

seedComprehensiveDemo();
