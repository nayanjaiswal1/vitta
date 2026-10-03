import { DataSource } from 'typeorm';
import { Category, CategoryKind } from '../entities';

export const defaultCategories = [
  // Income Categories
  {
    name: 'Salary',
    type: CategoryKind.INCOME,
    icon: 'Wallet',
    color: '#10B981',
    isDefault: true,
    description: 'Monthly salary or wages',
  },
  {
    name: 'Freelance',
    type: CategoryKind.INCOME,
    icon: 'Briefcase',
    color: '#3B82F6',
    isDefault: true,
    description: 'Freelance or contract work',
  },
  {
    name: 'Business',
    type: CategoryKind.INCOME,
    icon: 'Building2',
    color: '#8B5CF6',
    isDefault: true,
    description: 'Business income',
  },
  {
    name: 'Investments',
    type: CategoryKind.INCOME,
    icon: 'TrendingUp',
    color: '#06B6D4',
    isDefault: true,
    description: 'Investment returns and dividends',
  },
  {
    name: 'Gifts',
    type: CategoryKind.INCOME,
    icon: 'Gift',
    color: '#F59E0B',
    isDefault: true,
    description: 'Money received as gifts',
  },
  {
    name: 'Other Income',
    type: CategoryKind.INCOME,
    icon: 'Banknote',
    color: '#6366F1',
    isDefault: true,
    description: 'Other sources of income',
  },

  // Expense Categories
  {
    name: 'Food & Dining',
    type: CategoryKind.EXPENSE,
    icon: 'Utensils',
    color: '#EF4444',
    isDefault: true,
    description: 'Food, groceries, and dining out',
    children: [
      { name: 'Groceries', icon: 'ShoppingCart', color: '#DC2626' },
      { name: 'Restaurants', icon: 'UtensilsCrossed', color: '#F87171' },
      { name: 'Coffee & Tea', icon: 'Coffee', color: '#FCA5A5' },
      { name: 'Fast Food', icon: 'Pizza', color: '#FEE2E2' },
    ],
  },
  {
    name: 'Transportation',
    type: CategoryKind.EXPENSE,
    icon: 'Car',
    color: '#F59E0B',
    isDefault: true,
    description: 'Transport and vehicle expenses',
    children: [
      { name: 'Fuel', icon: 'Fuel', color: '#D97706' },
      { name: 'Public Transport', icon: 'Bus', color: '#F59E0B' },
      { name: 'Taxi & Rideshare', icon: 'CarTaxiFront', color: '#FBBF24' },
      { name: 'Maintenance', icon: 'Wrench', color: '#FCD34D' },
    ],
  },
  {
    name: 'Shopping',
    type: CategoryKind.EXPENSE,
    icon: 'ShoppingBag',
    color: '#EC4899',
    isDefault: true,
    description: 'Shopping and retail purchases',
    children: [
      { name: 'Clothing', icon: 'Shirt', color: '#DB2777' },
      { name: 'Electronics', icon: 'Laptop', color: '#F472B6' },
      { name: 'Home & Garden', icon: 'Home', color: '#F9A8D4' },
      { name: 'Gifts', icon: 'Gift', color: '#FBE7F3' },
    ],
  },
  {
    name: 'Entertainment',
    type: CategoryKind.EXPENSE,
    icon: 'Film',
    color: '#8B5CF6',
    isDefault: true,
    description: 'Entertainment and leisure',
    children: [
      { name: 'Movies & Shows', icon: 'Clapperboard', color: '#7C3AED' },
      { name: 'Games', icon: 'Gamepad2', color: '#A78BFA' },
      { name: 'Sports', icon: 'Trophy', color: '#C4B5FD' },
      { name: 'Hobbies', icon: 'Palette', color: '#EDE9FE' },
    ],
  },
  {
    name: 'Healthcare',
    type: CategoryKind.EXPENSE,
    icon: 'HeartPulse',
    color: '#14B8A6',
    isDefault: true,
    description: 'Health and medical expenses',
    children: [
      { name: 'Doctor', icon: 'Stethoscope', color: '#0D9488' },
      { name: 'Pharmacy', icon: 'Pill', color: '#2DD4BF' },
      { name: 'Insurance', icon: 'ShieldPlus', color: '#5EEAD4' },
      { name: 'Fitness', icon: 'Dumbbell', color: '#99F6E4' },
    ],
  },
  {
    name: 'Bills & Utilities',
    type: CategoryKind.EXPENSE,
    icon: 'Receipt',
    color: '#06B6D4',
    isDefault: true,
    description: 'Regular bills and utilities',
    children: [
      { name: 'Electricity', icon: 'Zap', color: '#0891B2' },
      { name: 'Water', icon: 'Droplets', color: '#22D3EE' },
      { name: 'Internet', icon: 'Wifi', color: '#67E8F9' },
      { name: 'Phone', icon: 'Smartphone', color: '#A5F3FC' },
    ],
  },
  {
    name: 'Housing',
    type: CategoryKind.EXPENSE,
    icon: 'Home',
    color: '#F97316',
    isDefault: true,
    description: 'Rent, mortgage, and housing costs',
    children: [
      { name: 'Rent', icon: 'Key', color: '#EA580C' },
      { name: 'Mortgage', icon: 'Landmark', color: '#FB923C' },
      { name: 'Maintenance', icon: 'Hammer', color: '#FDBA74' },
      { name: 'Property Tax', icon: 'FileText', color: '#FED7AA' },
    ],
  },
  {
    name: 'Education',
    type: CategoryKind.EXPENSE,
    icon: 'GraduationCap',
    color: '#3B82F6',
    isDefault: true,
    description: 'Education and learning expenses',
    children: [
      { name: 'Tuition', icon: 'School', color: '#2563EB' },
      { name: 'Books', icon: 'BookOpen', color: '#60A5FA' },
      { name: 'Courses', icon: 'MonitorPlay', color: '#93C5FD' },
      { name: 'Supplies', icon: 'Pencil', color: '#DBEAFE' },
    ],
  },
  {
    name: 'Personal Care',
    type: CategoryKind.EXPENSE,
    icon: 'Sparkles',
    color: '#A855F7',
    isDefault: true,
    description: 'Personal care and beauty',
    children: [
      { name: 'Haircut', icon: 'Scissors', color: '#9333EA' },
      { name: 'Spa', icon: 'Flower2', color: '#C084FC' },
      { name: 'Cosmetics', icon: 'SprayCan', color: '#D8B4FE' },
    ],
  },
  {
    name: 'Travel',
    type: CategoryKind.EXPENSE,
    icon: 'Plane',
    color: '#10B981',
    isDefault: true,
    description: 'Travel and vacation expenses',
    children: [
      { name: 'Flights', icon: 'PlaneTakeoff', color: '#059669' },
      { name: 'Hotels', icon: 'Hotel', color: '#34D399' },
      { name: 'Activities', icon: 'Ticket', color: '#6EE7B7' },
    ],
  },
  {
    name: 'Insurance',
    type: CategoryKind.EXPENSE,
    icon: 'Shield',
    color: '#6366F1',
    isDefault: true,
    description: 'Insurance premiums',
  },
  {
    name: 'Taxes',
    type: CategoryKind.EXPENSE,
    icon: 'Percent',
    color: '#EF4444',
    isDefault: true,
    description: 'Tax payments',
  },
  {
    name: 'Savings',
    type: CategoryKind.EXPENSE,
    icon: 'PiggyBank',
    color: '#10B981',
    isDefault: true,
    description: 'Savings and investments',
  },
  {
    name: 'Debt Payment',
    type: CategoryKind.EXPENSE,
    icon: 'CreditCard',
    color: '#F59E0B',
    isDefault: true,
    description: 'Loan and credit card payments',
  },
  {
    name: 'Charity',
    type: CategoryKind.EXPENSE,
    icon: 'Heart',
    color: '#EC4899',
    isDefault: true,
    description: 'Charitable donations',
  },
  {
    name: 'Family Support',
    type: CategoryKind.EXPENSE,
    icon: 'HandHeart',
    color: '#F97316',
    isDefault: true,
    description: 'Money sent to family that is not paid back',
  },
  {
    name: 'Other Expenses',
    type: CategoryKind.EXPENSE,
    icon: 'MoreHorizontal',
    color: '#6B7280',
    isDefault: true,
    description: 'Miscellaneous expenses',
  },
];

export async function seedDefaultCategories(dataSource: DataSource) {
  const categoryRepository = dataSource.getRepository(Category);

  // Check if categories already exist
  const existingCount = await categoryRepository.count({ where: { isDefault: true } });
  if (existingCount > 0) {
    console.log('Default categories already exist. Updating icons...');

    for (const categoryData of defaultCategories) {
      const { children, ...parentData } = categoryData as any;

      // Update parent category
      const existingParent = await categoryRepository.findOne({
        where: { name: parentData.name, isDefault: true },
      });

      if (existingParent) {
        existingParent.icon = parentData.icon;
        existingParent.color = parentData.color;
        const savedParent = await categoryRepository.save(existingParent);

        // Update children if they exist
        if (children && children.length > 0) {
          for (const childData of children) {
            const existingChild = await categoryRepository.findOne({
              where: { name: childData.name, isDefault: true, parent: { id: savedParent.id } },
            });

            if (existingChild) {
              existingChild.icon = childData.icon;
              existingChild.color = childData.color;
              await categoryRepository.save(existingChild);
            }
          }
        }
      }
    }
    console.log('Default categories updated successfully');
    return;
  }

  console.log('Seeding default categories...');

  for (const categoryData of defaultCategories) {
    const { children, ...parentData } = categoryData as any;

    // Create parent category. Seed data uses `type`, but the entity column is `kind`.
    const parent = categoryRepository.create({
      ...parentData,
      kind: parentData.type,
      userId: null,
    });
    const savedParent = await categoryRepository.save(parent);

    // Create children if they exist
    if (children && children.length > 0) {
      for (const childData of children) {
        const child = categoryRepository.create({
          ...childData,
          kind: parentData.type,
          isDefault: true,
          userId: null,
          parent: savedParent,
        });
        await categoryRepository.save(child);
      }
    }
  }

  console.log('Default categories seeded successfully');
}
