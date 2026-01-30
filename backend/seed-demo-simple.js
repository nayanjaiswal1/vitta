const { Client } = require('pg');
const bcrypt = require('bcryptjs');

/**
 * Simple Demo Data Seeder
 * Uses raw SQL queries to avoid TypeORM permission issues
 */

async function seedDemoData() {
  const client = new Client({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: 'postgres',
    database: 'fms_db',
  });

  try {
    await client.connect();
    console.log('🚀 Starting demo data seed...\n');

    // Helper functions
    const getDate = (monthsAgo, day) => {
      const date = new Date();
      date.setMonth(date.getMonth() - monthsAgo);
      date.setDate(day);
      return date.toISOString().split('T')[0];
    };

    // ==================== 1. CREATE DEMO USER ====================
    console.log('👤 Creating demo user...');
    const hashedPassword = await bcrypt.hash('demo123', 10);

    await client.query(
      `INSERT INTO users (email, password, "firstName", "lastName", "isDemo", "isActive", "emailVerified", role, "subscriptionTier", currency, language, region, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW())
       ON CONFLICT (email) DO UPDATE SET
         "isDemo" = true,
         "subscriptionTier" = 'premium',
         "emailVerified" = true,
         "isActive" = true`,
      ['demo@fms.app', hashedPassword, 'Demo', 'User', true, true, true, 'user', 'premium', 'USD', 'en', 'US']
    );

    const demoUserResult = await client.query(
      `SELECT id FROM users WHERE email = 'demo@fms.app'`
    );
    const demoUserId = demoUserResult.rows[0].id;
    console.log(`✅ Demo user created (ID: ${demoUserId})\n`);

    // ==================== 2. CREATE DEMO FRIENDS ====================
    console.log('👥 Creating demo friends...');
    const friendsData = [
      { email: 'alice.johnson@example.com', firstName: 'Alice', lastName: 'Johnson' },
      { email: 'bob.smith@example.com', firstName: 'Bob', lastName: 'Smith' },
      { email: 'charlie.brown@example.com', firstName: 'Charlie', lastName: 'Brown' },
    ];

    const friendIds = [];
    for (const friend of friendsData) {
      await client.query(
        `INSERT INTO users (email, password, "firstName", "lastName", "isDemo", "isActive", "emailVerified", role, "subscriptionTier", currency, "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, true, true, true, 'user', 'free', 'USD', NOW(), NOW())
         ON CONFLICT (email) DO UPDATE SET "isDemo" = true`,
        [friend.email, hashedPassword, friend.firstName, friend.lastName]
      );

      const friendResult = await client.query(
        `SELECT id FROM users WHERE email = $1`, [friend.email]
      );
      friendIds.push(friendResult.rows[0].id);

      // Create connections
      await client.query(
        `INSERT INTO user_connections (status, "userId", "connectedUserId", "createdAt", "updatedAt")
         VALUES ('accepted', $1, $2, NOW(), NOW())
         ON CONFLICT DO NOTHING`,
        [demoUserId, friendResult.rows[0].id]
      );

      console.log(`✅ Created friend: ${friend.firstName} ${friend.lastName}`);
    }
    console.log('');

    // ==================== 3. CREATE ACCOUNTS ====================
    console.log('🏦 Creating accounts...');
    const accountsData = [
      { name: 'Primary Checking', type: 'bank', balance: 5240.50, bankName: 'Chase Bank', accountNumber: '****1234' },
      { name: 'Savings Account', type: 'bank', balance: 12500.00, bankName: 'Chase Bank', accountNumber: '****5678' },
      { name: 'Credit Card', type: 'card', balance: -1850.75, bankName: 'American Express', accountNumber: '****9012' },
      { name: 'Investment Account', type: 'investment', balance: 25000.00, bankName: 'Vanguard', accountNumber: '****3456' },
    ];

    const accountIds = [];
    for (const account of accountsData) {
      const result = await client.query(
        `INSERT INTO accounts (name, type, balance, "bankName", "accountNumber", "userId", "isActive", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, true, NOW(), NOW())
         RETURNING id`,
        [account.name, account.type, account.balance, account.bankName, account.accountNumber, demoUserId]
      );
      accountIds.push(result.rows[0].id);
      console.log(`✅ ${account.name}: $${account.balance}`);
    }
    console.log('');

    // ==================== 4. GET CATEGORIES ====================
    console.log('📂 Fetching categories...');
    const categoriesResult = await client.query(
      `SELECT id, name, type FROM categories WHERE "isDefault" = true`
    );
    const categories = categoriesResult.rows.reduce((acc, cat) => {
      if (!acc[cat.type]) acc[cat.type] = [];
      acc[cat.type].push(cat);
      return acc;
    }, {});
    console.log(`✅ Found ${categoriesResult.rows.length} categories\n`);

    // ==================== 5. CREATE TRANSACTIONS ====================
    console.log('💳 Creating transactions...');

    const findCategory = (type, name) => {
      const cats = categories[type] || [];
      return cats.find(c => c.name === name) || cats[0];
    };

    const transactions = [
      // Current Month
      { date: getDate(0, 1), type: 'income', description: 'Monthly Salary', amount: 5500, category: 'Salary', account: 0 },
      { date: getDate(0, 15), type: 'income', description: 'Freelance Project', amount: 1200, category: 'Freelance', account: 0 },
      { date: getDate(0, 2), type: 'expense', description: 'Rent Payment', amount: 1800, category: 'Rent', account: 0 },
      { date: getDate(0, 5), type: 'expense', description: 'Whole Foods', amount: 156.32, category: 'Groceries', account: 0 },
      { date: getDate(0, 7), type: 'expense', description: 'Gas Station', amount: 45.00, category: 'Fuel', account: 2 },
      { date: getDate(0, 8), type: 'expense', description: 'Italian Restaurant', amount: 87.50, category: 'Restaurants', account: 2 },
      { date: getDate(0, 10), type: 'expense', description: 'Electric Bill', amount: 125.00, category: 'Electricity', account: 0 },
      { date: getDate(0, 12), type: 'expense', description: 'Netflix', amount: 15.99, category: 'Entertainment', account: 2 },
      { date: getDate(0, 14), type: 'expense', description: 'Trader Joes', amount: 92.45, category: 'Groceries', account: 0 },
      { date: getDate(0, 16), type: 'expense', description: 'Coffee Shop', amount: 12.50, category: 'Restaurants', account: 2 },
      { date: getDate(0, 18), type: 'expense', description: 'Amazon', amount: 234.99, category: 'Shopping', account: 2 },
      { date: getDate(0, 20), type: 'expense', description: 'Gym', amount: 59.99, category: 'Healthcare', account: 0 },
      { date: getDate(0, 22), type: 'expense', description: 'Internet Bill', amount: 79.99, category: 'Internet', account: 0 },
      { date: getDate(0, 24), type: 'expense', description: 'Uber', amount: 35.20, category: 'Transportation', account: 2 },
      { date: getDate(0, 26), type: 'expense', description: 'Movie Tickets', amount: 28.00, category: 'Entertainment', account: 2 },
      // Previous Month
      { date: getDate(1, 1), type: 'income', description: 'Salary', amount: 5500, category: 'Salary', account: 0 },
      { date: getDate(1, 2), type: 'expense', description: 'Rent', amount: 1800, category: 'Rent', account: 0 },
      { date: getDate(1, 5), type: 'expense', description: 'Groceries', amount: 178.90, category: 'Groceries', account: 0 },
      { date: getDate(1, 10), type: 'expense', description: 'Electric', amount: 132.50, category: 'Electricity', account: 0 },
      { date: getDate(1, 15), type: 'income', description: 'Freelance', amount: 800, category: 'Freelance', account: 0 },
      // 2 Months Ago
      { date: getDate(2, 1), type: 'income', description: 'Salary', amount: 5500, category: 'Salary', account: 0 },
      { date: getDate(2, 2), type: 'expense', description: 'Rent', amount: 1800, category: 'Rent', account: 0 },
    ];

    let txnCount = 0;
    for (const txn of transactions) {
      const cat = findCategory(txn.type, txn.category);
      await client.query(
        `INSERT INTO transactions (
          date, type, description, amount, "categoryId", "accountId", "userId",
          "isRecurring", "createdAt", "updatedAt"
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, false, NOW(), NOW())`,
        [txn.date, txn.type, txn.description, txn.amount, cat?.id, accountIds[txn.account], demoUserId]
      );
      txnCount++;
    }
    console.log(`✅ Created ${txnCount} transactions\n`);

    // ==================== 6. CREATE BUDGETS ====================
    console.log('📊 Creating budgets...');

    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const budgets = [
      { category: 'Groceries', amount: 400 },
      { category: 'Restaurants', amount: 300 },
      { category: 'Transportation', amount: 200 },
      { category: 'Entertainment', amount: 150 },
      { category: 'Shopping', amount: 300 },
      { category: 'Bills & Utilities', amount: 350 },
      { category: 'Rent', amount: 1800 },
    ];

    for (const budget of budgets) {
      const cat = findCategory('expense', budget.category);
      if (cat) {
        await client.query(
          `INSERT INTO budgets (
            name, amount, period, type, "startDate", "endDate", "categoryId",
            "userId", "isActive", "createdAt", "updatedAt"
          )
           VALUES ($1, $2, 'monthly', 'category', $3, $4, $5, $6, true, NOW(), NOW())
           ON CONFLICT DO NOTHING`,
          [`${budget.category} Budget`, budget.amount, firstDay, lastDay, cat.id, demoUserId]
        );
      }
    }
    console.log(`✅ Created ${budgets.length} budgets\n`);

    // ==================== 7. CREATE GROUP ====================
    console.log('👥 Creating group...');

    const groupResult = await client.query(
      `INSERT INTO groups (
        name, description, "createdBy", currency,
        "createdAt", "updatedAt"
      )
       VALUES ($1, $2, $3, 'USD', NOW(), NOW())
       RETURNING id`,
      ['Weekend Trip to Lake Tahoe', 'Shared expenses for weekend getaway', demoUserId]
    );
    const groupId = groupResult.rows[0].id;

    await client.query(
      `INSERT INTO group_members ("groupId", "userId", role, "createdAt", "updatedAt")
       VALUES
         ($1, $2, 'admin', NOW(), NOW()),
         ($1, $3, 'member', NOW(), NOW())`,
      [groupId, demoUserId, friendIds[0]]
    );

    console.log(`✅ Created group with members\n`);

    // ==================== 8. CREATE LEND/BORROW ====================
    console.log('💰 Creating lend/borrow records...');

    const today = getDate(0, new Date().getDate());
    await client.query(
      `INSERT INTO lend_borrow (
        type, amount, description, "personName", status, date, "dueDate",
        "userId", "createdAt", "updatedAt"
      )
       VALUES
         ('lend', 200, 'Car repair', 'Alice Johnson', 'pending', $1, $2, $3, NOW(), NOW()),
         ('borrow', 150, 'Concert tickets', 'Bob Smith', 'pending', $1, $4, $3, NOW(), NOW())`,
      [
        today,
        new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        demoUserId,
        new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      ]
    );

    console.log(`✅ Created 2 lend/borrow records\n`);

    // ==================== 9. CREATE INVESTMENTS ====================
    console.log('📈 Creating investments...');

    const investments = [
      { name: 'Apple Inc. (AAPL)', invested: 1500, current: 1755, type: 'stocks' },
      { name: 'Alphabet (GOOGL)', invested: 14000, current: 14750, type: 'stocks' },
      { name: 'Vanguard ETF (VTI)', invested: 11000, current: 11775, type: 'mutual_funds' },
    ];

    for (const inv of investments) {
      const gain = inv.current - inv.invested;
      const gainPct = ((gain / inv.invested) * 100).toFixed(1);

      await client.query(
        `INSERT INTO investments (
          name, type, "investedAmount", "currentValue", "investmentDate",
          "userId", "createdAt", "updatedAt"
        )
         VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())`,
        [inv.name, inv.type, inv.invested, inv.current, getDate(3, 1), demoUserId]
      );
      console.log(`✅ ${inv.name} (+${gainPct}%)`);
    }
    console.log('');

    // ==================== SUMMARY ====================
    console.log('==========================================');
    console.log('✅ DEMO DATA SEED COMPLETE!');
    console.log('==========================================\n');

    console.log('📋 Summary:');
    console.log(`   Demo User: demo@fms.app / demo123`);
    console.log(`   Accounts: ${accountsData.length}`);
    console.log(`   Transactions: ${txnCount}`);
    console.log(`   Budgets: Current month`);
    console.log(`   Friends: ${friendsData.length}`);
    console.log(`   Groups: 1`);
    console.log(`   Lend/Borrow: 2`);
    console.log(`   Investments: ${investments.length}`);
    console.log('');
    console.log('🎯 Visit: http://localhost:5173/demo');
    console.log('');

  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.detail) console.error('   Detail:', error.detail);
    process.exit(1);
  } finally {
    await client.end();
  }
}

seedDemoData();
