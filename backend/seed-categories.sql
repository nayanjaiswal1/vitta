-- Seed Default Categories for FMS
-- Run this with: psql -U postgres -d fms_db -f seed-categories.sql

-- Income Categories
INSERT INTO categories (id, name, type, icon, color, "isDefault", "isActive", "isArchived", "usageCount", "userId", "createdAt", "updatedAt")
VALUES
  (gen_random_uuid(), 'Salary', 'income', '💰', '#10B981', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Freelance', 'income', '💼', '#3B82F6', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Business', 'income', '🏢', '#8B5CF6', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Investments', 'income', '📈', '#06B6D4', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Gifts', 'income', '🎁', '#F59E0B', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Other Income', 'income', '💵', '#6366F1', true, true, false, 0, NULL, NOW(), NOW())
ON CONFLICT DO NOTHING;

-- Expense Categories
INSERT INTO categories (id, name, type, icon, color, "isDefault", "isActive", "isArchived", "usageCount", "userId", "createdAt", "updatedAt")
VALUES
  (gen_random_uuid(), 'Food & Dining', 'expense', '🍽️', '#EF4444', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Groceries', 'expense', '🛒', '#DC2626', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Restaurants', 'expense', '🍴', '#F87171', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Coffee & Tea', 'expense', '☕', '#FCA5A5', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Transportation', 'expense', '🚗', '#F59E0B', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Fuel', 'expense', '⛽', '#D97706', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Public Transport', 'expense', '🚌', '#F59E0B', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Taxi & Rideshare', 'expense', '🚕', '#FBBF24', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Shopping', 'expense', '🛍️', '#EC4899', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Clothing', 'expense', '👕', '#DB2777', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Electronics', 'expense', '💻', '#F472B6', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Entertainment', 'expense', '🎬', '#8B5CF6', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Movies & Shows', 'expense', '🎞️', '#7C3AED', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Games', 'expense', '🎮', '#A78BFA', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Healthcare', 'expense', '⚕️', '#14B8A6', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Doctor', 'expense', '🩺', '#0D9488', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Pharmacy', 'expense', '💊', '#2DD4BF', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Bills & Utilities', 'expense', '🧾', '#06B6D4', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Electricity', 'expense', '⚡', '#0891B2', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Water', 'expense', '💧', '#22D3EE', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Internet', 'expense', '📡', '#67E8F9', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Phone', 'expense', '📱', '#A5F3FC', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Housing', 'expense', '🏠', '#F97316', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Rent', 'expense', '🔑', '#EA580C', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Mortgage', 'expense', '🏦', '#FB923C', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Education', 'expense', '🎓', '#3B82F6', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Books', 'expense', '📚', '#60A5FA', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Courses', 'expense', '📖', '#93C5FD', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Personal Care', 'expense', '✨', '#A855F7', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Haircut', 'expense', '✂️', '#9333EA', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Travel', 'expense', '✈️', '#10B981', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Flights', 'expense', '🛫', '#059669', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Hotels', 'expense', '🏨', '#34D399', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Insurance', 'expense', '🛡️', '#6366F1', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Taxes', 'expense', '💼', '#EF4444', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Savings', 'expense', '🐷', '#10B981', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Debt Payment', 'expense', '💳', '#F59E0B', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Charity', 'expense', '❤️', '#EC4899', true, true, false, 0, NULL, NOW(), NOW()),
  (gen_random_uuid(), 'Other Expenses', 'expense', '📝', '#6B7280', true, true, false, 0, NULL, NOW(), NOW())
ON CONFLICT DO NOTHING;

-- Display results
SELECT COUNT(*) as total_categories,
       SUM(CASE WHEN type = 'income' THEN 1 ELSE 0 END) as income_categories,
       SUM(CASE WHEN type = 'expense' THEN 1 ELSE 0 END) as expense_categories
FROM categories
WHERE "isDefault" = true;
