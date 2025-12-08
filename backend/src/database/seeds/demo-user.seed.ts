import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import {
  User,
  Account,
  Transaction,
  Category,
  Budget,
  Tag,
} from '@database/entities';
import { UserRole, SubscriptionTier } from '@database/entities/user.entity';
import { AccountType } from '@database/entities/account.entity';
import { TransactionType } from '@database/entities/transaction.entity';

export async function seedDemoUser(dataSource: DataSource) {
  const userRepository = dataSource.getRepository(User);
  const accountRepository = dataSource.getRepository(Account);
  const transactionRepository = dataSource.getRepository(Transaction);
  const categoryRepository = dataSource.getRepository(Category);
  const budgetRepository = dataSource.getRepository(Budget);
  const tagRepository = dataSource.getRepository(Tag);

  // Check if demo user already exists
  const existingDemoUser = await userRepository.findOne({
    where: { email: 'demo@fms.app' },
  });

  if (existingDemoUser) {
    console.log('Demo user already exists. Skipping seed.');
    return;
  }

  console.log('Creating demo user...');

  // Create demo user
  const hashedPassword = await bcrypt.hash('demo123', 10);
  const demoUser = userRepository.create({
    email: 'demo@fms.app',
    password: hashedPassword,
    firstName: 'Demo',
    lastName: 'User',
    role: UserRole.USER,
    subscriptionTier: SubscriptionTier.PREMIUM,
    isActive: true,
    isDemo: true,
    emailVerified: true,
  });

  await userRepository.save(demoUser);
  console.log('Demo user created:', demoUser.email);

  // Create demo accounts
  const checkingAccount = accountRepository.create({
    user: demoUser,
    name: 'Main Checking',
    type: AccountType.CHECKING,
    balance: 5420.50,
    currency: 'USD',
  });

  const savingsAccount = accountRepository.create({
    user: demoUser,
    name: 'Emergency Savings',
    type: AccountType.SAVINGS,
    balance: 12500.00,
    currency: 'USD',
  });

  const creditCard = accountRepository.create({
    user: demoUser,
    name: 'Credit Card',
    type: AccountType.CREDIT_CARD,
    balance: -1234.75,
    currency: 'USD',
  });

  await accountRepository.save([checkingAccount, savingsAccount, creditCard]);
  console.log('Demo accounts created');

  // Create default categories
  const categories = await categoryRepository.find({
    where: { user: null }, // Get system categories
  });

  // Find or create specific categories
  let groceriesCategory = categories.find((c) => c.name === 'Groceries');
  let transportCategory = categories.find((c) => c.name === 'Transportation');
  let entertainmentCategory = categories.find((c) => c.name === 'Entertainment');
  let salaryCategory = categories.find((c) => c.name === 'Salary');
  let utilitiesCategory = categories.find((c) => c.name === 'Utilities');
  let diningCategory = categories.find((c) => c.name === 'Dining Out');
  let shoppingCategory = categories.find((c) => c.name === 'Shopping');

  // If system categories don't exist, create custom ones
  if (!groceriesCategory) {
    groceriesCategory = await categoryRepository.save(
      categoryRepository.create({
        name: 'Groceries',
        type: 'expense',
        icon: '🛒',
        color: '#10B981',
        user: demoUser,
      }),
    );
  }

  if (!transportCategory) {
    transportCategory = await categoryRepository.save(
      categoryRepository.create({
        name: 'Transportation',
        type: 'expense',
        icon: '🚗',
        color: '#3B82F6',
        user: demoUser,
      }),
    );
  }

  if (!entertainmentCategory) {
    entertainmentCategory = await categoryRepository.save(
      categoryRepository.create({
        name: 'Entertainment',
        type: 'expense',
        icon: '🎬',
        color: '#8B5CF6',
        user: demoUser,
      }),
    );
  }

  if (!salaryCategory) {
    salaryCategory = await categoryRepository.save(
      categoryRepository.create({
        name: 'Salary',
        type: 'income',
        icon: '💰',
        color: '#10B981',
        user: demoUser,
      }),
    );
  }

  if (!utilitiesCategory) {
    utilitiesCategory = await categoryRepository.save(
      categoryRepository.create({
        name: 'Utilities',
        type: 'expense',
        icon: '⚡',
        color: '#F59E0B',
        user: demoUser,
      }),
    );
  }

  if (!diningCategory) {
    diningCategory = await categoryRepository.save(
      categoryRepository.create({
        name: 'Dining Out',
        type: 'expense',
        icon: '🍽️',
        color: '#EF4444',
        user: demoUser,
      }),
    );
  }

  if (!shoppingCategory) {
    shoppingCategory = await categoryRepository.save(
      categoryRepository.create({
        name: 'Shopping',
        type: 'expense',
        icon: '🛍️',
        color: '#EC4899',
        user: demoUser,
      }),
    );
  }

  // Create demo tags
  const recurringTag = tagRepository.create({
    user: demoUser,
    name: 'Recurring',
    color: '#3B82F6',
  });

  const essentialTag = tagRepository.create({
    user: demoUser,
    name: 'Essential',
    color: '#10B981',
  });

  const discretionaryTag = tagRepository.create({
    user: demoUser,
    name: 'Discretionary',
    color: '#F59E0B',
  });

  await tagRepository.save([recurringTag, essentialTag, discretionaryTag]);
  console.log('Demo tags created');

  // Create demo transactions (last 3 months)
  const now = new Date();
  const transactions = [];

  // Monthly salary
  for (let i = 0; i < 3; i++) {
    const date = new Date(now);
    date.setMonth(date.getMonth() - i);
    date.setDate(1);

    transactions.push(
      transactionRepository.create({
        user: demoUser,
        account: checkingAccount,
        type: TransactionType.INCOME,
        category: salaryCategory,
        amount: 4500,
        description: 'Monthly Salary',
        date,
        tags: [recurringTag],
      }),
    );
  }

  // Sample expenses
  const expenseData = [
    { days: 2, desc: 'Netflix Subscription', amount: 15.99, cat: entertainmentCategory, acc: creditCard, tags: [recurringTag] },
    { days: 3, desc: 'Grocery Shopping', amount: 87.42, cat: groceriesCategory, acc: checkingAccount, tags: [essentialTag] },
    { days: 5, desc: 'Gas Station', amount: 45.00, cat: transportCategory, acc: checkingAccount, tags: [essentialTag] },
    { days: 7, desc: 'Restaurant Dinner', amount: 62.50, cat: diningCategory, acc: creditCard, tags: [discretionaryTag] },
    { days: 10, desc: 'Electric Bill', amount: 125.00, cat: utilitiesCategory, acc: checkingAccount, tags: [recurringTag, essentialTag] },
    { days: 12, desc: 'Online Shopping', amount: 156.99, cat: shoppingCategory, acc: creditCard, tags: [discretionaryTag] },
    { days: 14, desc: 'Grocery Shopping', amount: 95.20, cat: groceriesCategory, acc: checkingAccount, tags: [essentialTag] },
    { days: 16, desc: 'Movie Tickets', amount: 28.00, cat: entertainmentCategory, acc: creditCard, tags: [discretionaryTag] },
    { days: 18, desc: 'Gas Station', amount: 42.00, cat: transportCategory, acc: checkingAccount, tags: [essentialTag] },
    { days: 21, desc: 'Coffee Shop', amount: 12.50, cat: diningCategory, acc: creditCard, tags: [discretionaryTag] },
    { days: 23, desc: 'Grocery Shopping', amount: 78.90, cat: groceriesCategory, acc: checkingAccount, tags: [essentialTag] },
    { days: 25, desc: 'Internet Bill', amount: 79.99, cat: utilitiesCategory, acc: checkingAccount, tags: [recurringTag, essentialTag] },
    { days: 28, desc: 'Clothing Store', amount: 120.00, cat: shoppingCategory, acc: creditCard, tags: [discretionaryTag] },
    { days: 30, desc: 'Lunch with Friends', amount: 45.75, cat: diningCategory, acc: creditCard, tags: [discretionaryTag] },
  ];

  for (const expense of expenseData) {
    const date = new Date(now);
    date.setDate(date.getDate() - expense.days);

    transactions.push(
      transactionRepository.create({
        user: demoUser,
        account: expense.acc,
        type: TransactionType.EXPENSE,
        category: expense.cat,
        amount: expense.amount,
        description: expense.desc,
        date,
        tags: expense.tags || [],
      }),
    );
  }

  await transactionRepository.save(transactions);
  console.log(`Created ${transactions.length} demo transactions`);

  // Create demo budgets
  const budgets = [
    {
      name: 'Monthly Groceries',
      category: groceriesCategory,
      amount: 400,
      period: 'monthly' as const,
    },
    {
      name: 'Transportation',
      category: transportCategory,
      amount: 200,
      period: 'monthly' as const,
    },
    {
      name: 'Entertainment & Dining',
      category: diningCategory,
      amount: 250,
      period: 'monthly' as const,
    },
    {
      name: 'Shopping',
      category: shoppingCategory,
      amount: 300,
      period: 'monthly' as const,
    },
  ];

  for (const budgetData of budgets) {
    const budget = budgetRepository.create({
      user: demoUser,
      name: budgetData.name,
      category: budgetData.category,
      amount: budgetData.amount,
      period: budgetData.period,
      startDate: new Date(now.getFullYear(), now.getMonth(), 1),
      endDate: new Date(now.getFullYear(), now.getMonth() + 1, 0),
    });

    await budgetRepository.save(budget);
  }

  console.log('Demo budgets created');
  console.log('Demo user seeding completed successfully!');
  console.log('\nDemo Account Credentials:');
  console.log('Email: demo@fms.app');
  console.log('Password: demo123');
}
