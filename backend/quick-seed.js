const { Client } = require('pg');

const categories = [
  // Income
  { name: 'Salary', type: 'income', icon: '💰', color: '#10B981' },
  { name: 'Freelance', type: 'income', icon: '💼', color: '#3B82F6' },
  { name: 'Business', type: 'income', icon: '🏢', color: '#8B5CF6' },
  { name: 'Investments', type: 'income', icon: '📈', color: '#06B6D4' },
  { name: 'Gifts', type: 'income', icon: '🎁', color: '#F59E0B' },

  // Expense
  { name: 'Food & Dining', type: 'expense', icon: '🍽️', color: '#EF4444' },
  { name: 'Groceries', type: 'expense', icon: '🛒', color: '#DC2626' },
  { name: 'Restaurants', type: 'expense', icon: '🍴', color: '#F87171' },
  { name: 'Transportation', type: 'expense', icon: '🚗', color: '#F59E0B' },
  { name: 'Fuel', type: 'expense', icon: '⛽', color: '#D97706' },
  { name: 'Shopping', type: 'expense', icon: '🛍️', color: '#EC4899' },
  { name: 'Clothing', type: 'expense', icon: '👕', color: '#DB2777' },
  { name: 'Entertainment', type: 'expense', icon: '🎬', color: '#8B5CF6' },
  { name: 'Healthcare', type: 'expense', icon: '⚕️', color: '#14B8A6' },
  { name: 'Bills & Utilities', type: 'expense', icon: '🧾', color: '#06B6D4' },
  { name: 'Electricity', type: 'expense', icon: '⚡', color: '#0891B2' },
  { name: 'Water', type: 'expense', icon: '💧', color: '#22D3EE' },
  { name: 'Internet', type: 'expense', icon: '📡', color: '#67E8F9' },
  { name: 'Housing', type: 'expense', icon: '🏠', color: '#F97316' },
  { name: 'Rent', type: 'expense', icon: '🔑', color: '#EA580C' },
  { name: 'Education', type: 'expense', icon: '🎓', color: '#3B82F6' },
  { name: 'Personal Care', type: 'expense', icon: '✨', color: '#A855F7' },
  { name: 'Travel', type: 'expense', icon: '✈️', color: '#10B981' },
  { name: 'Insurance', type: 'expense', icon: '🛡️', color: '#6366F1' },
  { name: 'Savings', type: 'expense', icon: '🐷', color: '#10B981' },
  { name: 'Other', type: 'expense', icon: '📝', color: '#6B7280' },
];

async function seedCategories() {
  const client = new Client({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: 'postgres',
    database: 'fms_db',
  });

  try {
    await client.connect();
    console.log('✅ Connected to database\n');

    let created = 0;
    let skipped = 0;

    for (const cat of categories) {
      try {
        await client.query(
          `INSERT INTO categories (name, type, icon, color, "isDefault", "isActive", "isArchived", "usageCount", "userId", "createdAt", "updatedAt")
           VALUES ($1, $2, $3, $4, true, true, false, 0, NULL, NOW(), NOW())`,
          [cat.name, cat.type, cat.icon, cat.color]
        );
        console.log(`✅ Created: ${cat.name}`);
        created++;
      } catch (err) {
        if (err.code === '23505') { // Duplicate key
          console.log(`⏭️  Skipped: ${cat.name} (already exists)`);
          skipped++;
        } else {
          console.log(`❌ Failed: ${cat.name} - ${err.message}`);
        }
      }
    }

    const result = await client.query(
      `SELECT COUNT(*) as total FROM categories WHERE "isDefault" = true`
    );

    console.log(`\n✅ Done!`);
    console.log(`   Created: ${created}`);
    console.log(`   Skipped: ${skipped}`);
    console.log(`   Total default categories: ${result.rows[0].total}`);

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

seedCategories();
