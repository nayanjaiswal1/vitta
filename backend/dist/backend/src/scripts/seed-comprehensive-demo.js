"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const path_1 = require("path");
const database_config_1 = __importDefault(require("../config/database.config"));
const bcrypt = __importStar(require("bcryptjs"));
const dotenv = __importStar(require("dotenv"));
dotenv.config({ path: (0, path_1.resolve)(__dirname, '../../.env') });
const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || 'demo123';
async function seedComprehensiveDemo() {
    try {
        console.log('🚀 Starting comprehensive demo data seed...\n');
        console.log('Connecting to database...');
        await database_config_1.default.initialize();
        console.log('✅ Database connection established\n');
        console.log('👤 Creating demo user...');
        const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 10);
        await database_config_1.default.query(`INSERT INTO users (email, password, "firstName", "lastName", "isDemo", "isActive", "emailVerified", role, "subscriptionTier", currency, language, region, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW())
       ON CONFLICT (email) DO UPDATE SET
         "isDemo" = true,
         "subscriptionTier" = 'premium',
         "emailVerified" = true,
         "isActive" = true`, [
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
        ]);
        const demoUserResult = await database_config_1.default.query(`SELECT id FROM users WHERE email = 'demo@fms.app'`);
        const demoUserId = demoUserResult[0].id;
        console.log(`✅ Demo user created/updated (ID: ${demoUserId})\n`);
        console.log('👥 Creating demo friends...');
        const friendsData = [
            { email: 'alice.johnson@example.com', firstName: 'Alice', lastName: 'Johnson' },
            { email: 'bob.smith@example.com', firstName: 'Bob', lastName: 'Smith' },
            { email: 'charlie.brown@example.com', firstName: 'Charlie', lastName: 'Brown' },
        ];
        const friendIds = [];
        for (const friend of friendsData) {
            await database_config_1.default.query(`INSERT INTO users (email, password, "firstName", "lastName", "isDemo", "isActive", "emailVerified", role, "subscriptionTier", currency, "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, true, true, true, 'user', 'free', 'USD', NOW(), NOW())
         ON CONFLICT (email) DO UPDATE SET "isDemo" = true`, [friend.email, hashedPassword, friend.firstName, friend.lastName]);
            const friendResult = await database_config_1.default.query(`SELECT id FROM users WHERE email = $1`, [
                friend.email,
            ]);
            friendIds.push(friendResult[0].id);
            await database_config_1.default.query(`INSERT INTO user_connections (status, "userId", "connectedUserId", "createdAt", "updatedAt")
         VALUES ('accepted', $1, $2, NOW(), NOW())
         ON CONFLICT DO NOTHING`, [demoUserId, friendResult[0].id]);
            await database_config_1.default.query(`INSERT INTO user_connections (status, "userId", "connectedUserId", "createdAt", "updatedAt")
         VALUES ('accepted', $1, $2, NOW(), NOW())
         ON CONFLICT DO NOTHING`, [friendResult[0].id, demoUserId]);
            console.log(`✅ Created friend: ${friend.firstName} ${friend.lastName}`);
        }
        console.log('');
        console.log('🏦 Creating accounts...');
        const accountsData = [
            {
                name: 'Primary Checking',
                type: 'bank',
                balance: 5240.5,
                institution: 'Chase Bank',
                accountNumber: '****1234',
            },
            {
                name: 'Savings Account',
                type: 'bank',
                balance: 12500.0,
                institution: 'Chase Bank',
                accountNumber: '****5678',
            },
            {
                name: 'Credit Card',
                type: 'card',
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
        const accountIds = [];
        for (const account of accountsData) {
            const result = await database_config_1.default.query(`INSERT INTO accounts (name, type, balance, "bankName", "accountNumber", "userId", "isActive", version, "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, true, 1, NOW(), NOW())
         RETURNING id`, [
                account.name,
                account.type,
                account.balance,
                account.institution,
                account.accountNumber,
                demoUserId,
            ]);
            accountIds.push(result[0].id);
            console.log(`✅ Created account: ${account.name} ($${account.balance})`);
        }
        console.log('');
        console.log('📂 Fetching categories...');
        const categoriesResult = await database_config_1.default.query(`SELECT id, name, type FROM categories WHERE "isDefault" = true`);
        const categories = categoriesResult.reduce((acc, cat) => {
            if (!acc[cat.type])
                acc[cat.type] = [];
            acc[cat.type].push(cat);
            return acc;
        }, {});
        console.log(`✅ Found ${categoriesResult.length} categories\n`);
        console.log('🏷️ Creating tags...');
        const tagsData = ['Business', 'Tax Deductible', 'Urgent', 'Personal', 'Recurring', 'One-time'];
        const tagIds = [];
        for (const tagName of tagsData) {
            const result = await database_config_1.default.query(`INSERT INTO tags (name, color, "userId", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, NOW(), NOW())
         ON CONFLICT DO NOTHING
         RETURNING id`, [tagName, '#' + Math.floor(Math.random() * 16777215).toString(16), demoUserId]);
            if (result[0])
                tagIds.push(result[0].id);
            console.log(`✅ Created tag: ${tagName}`);
        }
        console.log('');
        console.log('💳 Creating transactions...');
        const getDate = (monthsAgo, day) => {
            const date = new Date();
            date.setMonth(date.getMonth() - monthsAgo);
            date.setDate(day);
            return date.toISOString().split('T')[0];
        };
        const currentMonthTransactions = [
            {
                date: getDate(0, 1),
                type: 'income',
                description: 'Monthly Salary',
                amount: 5500,
                category: categories.income.find((c) => c.name === 'Salary'),
                account: accountIds[0],
            },
            {
                date: getDate(0, 15),
                type: 'income',
                description: 'Freelance Project Payment',
                amount: 1200,
                category: categories.income.find((c) => c.name === 'Freelance'),
                account: accountIds[0],
            },
            {
                date: getDate(0, 2),
                type: 'expense',
                description: 'Rent Payment',
                amount: 1800,
                category: categories.expense.find((c) => c.name === 'Rent'),
                account: accountIds[0],
            },
            {
                date: getDate(0, 5),
                type: 'expense',
                description: 'Grocery Shopping - Whole Foods',
                amount: 156.32,
                category: categories.expense.find((c) => c.name === 'Groceries'),
                account: accountIds[0],
            },
            {
                date: getDate(0, 7),
                type: 'expense',
                description: 'Gas Station',
                amount: 45.0,
                category: categories.expense.find((c) => c.name === 'Fuel'),
                account: accountIds[2],
            },
            {
                date: getDate(0, 8),
                type: 'expense',
                description: 'Dinner at Italian Restaurant',
                amount: 87.5,
                category: categories.expense.find((c) => c.name === 'Restaurants'),
                account: accountIds[2],
            },
            {
                date: getDate(0, 10),
                type: 'expense',
                description: 'Electric Bill',
                amount: 125.0,
                category: categories.expense.find((c) => c.name === 'Electricity'),
                account: accountIds[0],
            },
            {
                date: getDate(0, 12),
                type: 'expense',
                description: 'Netflix Subscription',
                amount: 15.99,
                category: categories.expense.find((c) => c.name === 'Entertainment'),
                account: accountIds[2],
            },
            {
                date: getDate(0, 14),
                type: 'expense',
                description: 'Grocery Shopping - Trader Joes',
                amount: 92.45,
                category: categories.expense.find((c) => c.name === 'Groceries'),
                account: accountIds[0],
            },
            {
                date: getDate(0, 16),
                type: 'expense',
                description: 'Coffee Shop',
                amount: 12.5,
                category: categories.expense.find((c) => c.name === 'Restaurants'),
                account: accountIds[2],
            },
            {
                date: getDate(0, 18),
                type: 'expense',
                description: 'Amazon Shopping',
                amount: 234.99,
                category: categories.expense.find((c) => c.name === 'Shopping'),
                account: accountIds[2],
            },
            {
                date: getDate(0, 20),
                type: 'expense',
                description: 'Gym Membership',
                amount: 59.99,
                category: categories.expense.find((c) => c.name === 'Healthcare'),
                account: accountIds[0],
            },
            {
                date: getDate(0, 22),
                type: 'expense',
                description: 'Internet Bill',
                amount: 79.99,
                category: categories.expense.find((c) => c.name === 'Internet'),
                account: accountIds[0],
            },
            {
                date: getDate(0, 24),
                type: 'expense',
                description: 'Uber Rides',
                amount: 35.2,
                category: categories.expense.find((c) => c.name === 'Transportation'),
                account: accountIds[2],
            },
            {
                date: getDate(0, 26),
                type: 'expense',
                description: 'Movie Tickets',
                amount: 28.0,
                category: categories.expense.find((c) => c.name === 'Entertainment'),
                account: accountIds[2],
            },
        ];
        const previousMonthTransactions = [
            {
                date: getDate(1, 1),
                type: 'income',
                description: 'Monthly Salary',
                amount: 5500,
                category: categories.income.find((c) => c.name === 'Salary'),
                account: accountIds[0],
            },
            {
                date: getDate(1, 2),
                type: 'expense',
                description: 'Rent Payment',
                amount: 1800,
                category: categories.expense.find((c) => c.name === 'Rent'),
                account: accountIds[0],
            },
            {
                date: getDate(1, 5),
                type: 'expense',
                description: 'Grocery Shopping',
                amount: 178.9,
                category: categories.expense.find((c) => c.name === 'Groceries'),
                account: accountIds[0],
            },
            {
                date: getDate(1, 10),
                type: 'expense',
                description: 'Electric Bill',
                amount: 132.5,
                category: categories.expense.find((c) => c.name === 'Electricity'),
                account: accountIds[0],
            },
            {
                date: getDate(1, 12),
                type: 'expense',
                description: 'Dining Out',
                amount: 95.0,
                category: categories.expense.find((c) => c.name === 'Restaurants'),
                account: accountIds[2],
            },
            {
                date: getDate(1, 15),
                type: 'income',
                description: 'Freelance Work',
                amount: 800,
                category: categories.income.find((c) => c.name === 'Freelance'),
                account: accountIds[0],
            },
            {
                date: getDate(1, 18),
                type: 'expense',
                description: 'Shopping',
                amount: 156.3,
                category: categories.expense.find((c) => c.name === 'Shopping'),
                account: accountIds[2],
            },
            {
                date: getDate(1, 20),
                type: 'expense',
                description: 'Gas',
                amount: 52.0,
                category: categories.expense.find((c) => c.name === 'Fuel'),
                account: accountIds[2],
            },
            {
                date: getDate(1, 22),
                type: 'expense',
                description: 'Internet Bill',
                amount: 79.99,
                category: categories.expense.find((c) => c.name === 'Internet'),
                account: accountIds[0],
            },
            {
                date: getDate(1, 25),
                type: 'expense',
                description: 'Healthcare',
                amount: 45.0,
                category: categories.expense.find((c) => c.name === 'Healthcare'),
                account: accountIds[0],
            },
        ];
        const twoMonthsAgoTransactions = [
            {
                date: getDate(2, 1),
                type: 'income',
                description: 'Monthly Salary',
                amount: 5500,
                category: categories.income.find((c) => c.name === 'Salary'),
                account: accountIds[0],
            },
            {
                date: getDate(2, 2),
                type: 'expense',
                description: 'Rent Payment',
                amount: 1800,
                category: categories.expense.find((c) => c.name === 'Rent'),
                account: accountIds[0],
            },
            {
                date: getDate(2, 8),
                type: 'expense',
                description: 'Groceries',
                amount: 165.45,
                category: categories.expense.find((c) => c.name === 'Groceries'),
                account: accountIds[0],
            },
            {
                date: getDate(2, 15),
                type: 'expense',
                description: 'Utilities',
                amount: 145.0,
                category: categories.expense.find((c) => c.name === 'Bills & Utilities'),
                account: accountIds[0],
            },
            {
                date: getDate(2, 20),
                type: 'expense',
                description: 'Entertainment',
                amount: 78.5,
                category: categories.expense.find((c) => c.name === 'Entertainment'),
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
            await database_config_1.default.query(`INSERT INTO transactions (
          date, type, description, amount, "categoryId", "accountId", "userId",
          "isRecurring", version, "createdAt", "updatedAt"
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, false, 1, NOW(), NOW())`, [
                txn.date,
                txn.type,
                txn.description,
                txn.amount,
                txn.category?.id,
                txn.account,
                demoUserId,
            ]);
            transactionCount++;
        }
        console.log(`✅ Created ${transactionCount} transactions\n`);
        console.log('📊 Creating budgets...');
        const currentMonth = new Date().toISOString().slice(0, 7);
        const budgetCategories = [
            {
                category: categories.expense.find((c) => c.name === 'Groceries'),
                allocated: 400,
                spent: 248.77,
            },
            {
                category: categories.expense.find((c) => c.name === 'Restaurants'),
                allocated: 300,
                spent: 100,
            },
            {
                category: categories.expense.find((c) => c.name === 'Transportation'),
                allocated: 200,
                spent: 80.2,
            },
            {
                category: categories.expense.find((c) => c.name === 'Entertainment'),
                allocated: 150,
                spent: 43.99,
            },
            {
                category: categories.expense.find((c) => c.name === 'Shopping'),
                allocated: 300,
                spent: 234.99,
            },
            {
                category: categories.expense.find((c) => c.name === 'Bills & Utilities'),
                allocated: 350,
                spent: 204.99,
            },
            {
                category: categories.expense.find((c) => c.name === 'Rent'),
                allocated: 1800,
                spent: 1800,
            },
        ];
        const now = new Date();
        const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
            .toISOString()
            .split('T')[0];
        const currentMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0)
            .toISOString()
            .split('T')[0];
        for (const budget of budgetCategories) {
            if (!budget.category)
                continue;
            await database_config_1.default.query(`INSERT INTO budgets (
          name, amount, period, type, "startDate", "endDate", "categoryId", "userId",
          "isActive", "createdAt", "updatedAt"
        )
         VALUES ($1, $2, 'monthly', 'category', $3, $4, $5, $6, true, NOW(), NOW())
         ON CONFLICT DO NOTHING`, [
                budget.category.name + ' Budget',
                budget.allocated,
                currentMonthStart,
                currentMonthEnd,
                budget.category.id,
                demoUserId,
            ]);
        }
        console.log(`✅ Created budget for ${currentMonth}`);
        const previousMonth = new Date();
        previousMonth.setMonth(previousMonth.getMonth() - 1);
        const prevMonthStr = previousMonth.toISOString().slice(0, 7);
        const prevMonthStart = new Date(previousMonth.getFullYear(), previousMonth.getMonth(), 1)
            .toISOString()
            .split('T')[0];
        const prevMonthEnd = new Date(previousMonth.getFullYear(), previousMonth.getMonth() + 1, 0)
            .toISOString()
            .split('T')[0];
        const prevBudgetCategories = [
            {
                category: categories.expense.find((c) => c.name === 'Groceries'),
                allocated: 400,
            },
            {
                category: categories.expense.find((c) => c.name === 'Restaurants'),
                allocated: 300,
            },
            {
                category: categories.expense.find((c) => c.name === 'Shopping'),
                allocated: 300,
            },
            {
                category: categories.expense.find((c) => c.name === 'Bills & Utilities'),
                allocated: 350,
            },
            {
                category: categories.expense.find((c) => c.name === 'Rent'),
                allocated: 1800,
            },
        ];
        for (const budget of prevBudgetCategories) {
            if (!budget.category)
                continue;
            await database_config_1.default.query(`INSERT INTO budgets (
          name, amount, period, type, "startDate", "endDate", "categoryId", "userId",
          "isActive", "createdAt", "updatedAt"
        )
         VALUES ($1, $2, 'monthly', 'category', $3, $4, $5, $6, true, NOW(), NOW())
         ON CONFLICT DO NOTHING`, [
                budget.category.name + ' Budget',
                budget.allocated,
                prevMonthStart,
                prevMonthEnd,
                budget.category.id,
                demoUserId,
            ]);
        }
        console.log(`✅ Created budget for ${prevMonthStr}\n`);
        console.log('👥 Creating groups and shared expenses...');
        const groupResult = await database_config_1.default.query(`INSERT INTO groups (
        name, description, "createdBy", currency,
        "createdAt", "updatedAt"
      )
       VALUES ($1, $2, $3, 'USD', NOW(), NOW())
       RETURNING id`, ['Weekend Trip to Lake Tahoe', 'Shared expenses for our weekend getaway', demoUserId]);
        const groupId = groupResult[0].id;
        console.log(`✅ Created group: Weekend Trip to Lake Tahoe`);
        await database_config_1.default.query(`INSERT INTO group_members ("groupId", "userId", role, "createdAt", "updatedAt")
       VALUES
         ($1, $2, 'admin', NOW(), NOW()),
         ($1, $3, 'member', NOW(), NOW()),
         ($1, $4, 'member', NOW(), NOW())`, [groupId, demoUserId, friendIds[0], friendIds[1]]);
        console.log(`✅ Added 3 members to group`);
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
            await database_config_1.default.query(`INSERT INTO group_transactions (
          "groupId", description, amount, "paidBy", date, "splitType", splits,
          "createdBy", "createdAt", "updatedAt"
        )
         VALUES ($1, $2, $3, $4, $5, 'equal', '[]', $4, NOW(), NOW())`, [groupId, txn.description, txn.amount, txn.paidBy, txn.date]);
        }
        console.log(`✅ Created ${groupTransactions.length} group transactions\n`);
        console.log('💰 Creating lend/borrow records...');
        const lendBorrowRecords = [
            {
                type: 'lend',
                amount: 200,
                description: 'Lent money for car repair',
                personName: 'Alice Johnson',
                linkedUserId: friendIds[0],
                status: 'pending',
                dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            },
            {
                type: 'borrow',
                amount: 150,
                description: 'Borrowed for concert tickets',
                personName: 'Bob Smith',
                linkedUserId: friendIds[1],
                status: 'pending',
                dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            },
            {
                type: 'lend',
                amount: 50,
                description: 'Dinner split',
                personName: 'Charlie Brown',
                linkedUserId: friendIds[2],
                status: 'settled',
                dueDate: getDate(0, 15),
            },
        ];
        for (const record of lendBorrowRecords) {
            await database_config_1.default.query(`INSERT INTO lend_borrow (
          type, amount, description, "personName", "linkedUserId", status, "dueDate", date,
          "userId", "createdAt", "updatedAt"
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), $8, NOW(), NOW())`, [
                record.type,
                record.amount,
                record.description,
                record.personName,
                record.linkedUserId,
                record.status,
                record.dueDate,
                demoUserId,
            ]);
            console.log(`✅ Created ${record.type}: $${record.amount} - ${record.description}`);
        }
        console.log('');
        console.log('📈 Creating investments...');
        const investments = [
            {
                name: 'Apple Inc. (AAPL)',
                investedAmount: 1500.0,
                currentValue: 1755.0,
                type: 'stocks',
            },
            {
                name: 'Alphabet Inc. (GOOGL)',
                investedAmount: 14000.0,
                currentValue: 14750.0,
                type: 'stocks',
            },
            {
                name: 'Vanguard Total Market ETF (VTI)',
                investedAmount: 11000.0,
                currentValue: 11775.0,
                type: 'mutual_funds',
            },
            {
                name: 'Bitcoin (BTC)',
                investedAmount: 22500.0,
                currentValue: 26000.0,
                type: 'crypto',
            },
        ];
        for (const inv of investments) {
            await database_config_1.default.query(`INSERT INTO investments (
          name, "investedAmount", "currentValue", type, "userId",
          "investmentDate", "isActive", "createdAt", "updatedAt"
        )
         VALUES ($1, $2, $3, $4, $5, $6, true, NOW(), NOW())`, [inv.name, inv.investedAmount, inv.currentValue, inv.type, demoUserId, getDate(3, 1)]);
            const gain = (((inv.currentValue - inv.investedAmount) / inv.investedAmount) * 100).toFixed(2);
            console.log(`✅ Created investment: ${inv.name} (${gain}% gain)`);
        }
        console.log('');
        console.log('==========================================');
        console.log('✅ COMPREHENSIVE DEMO DATA SEED COMPLETE!');
        console.log('==========================================\n');
        console.log('📋 Summary:');
        console.log(`   Demo User: demo@fms.app (passwordHash: ${DEMO_PASSWORD === 'demo123' ? 'demo123' : 'set via DEMO_USER_PASSWORD'})`);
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
    }
    catch (error) {
        console.error('❌ Error seeding demo data:', error);
        process.exit(1);
    }
    finally {
        await database_config_1.default.destroy();
    }
}
seedComprehensiveDemo();
//# sourceMappingURL=seed-comprehensive-demo.js.map