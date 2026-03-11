import { MigrationInterface, QueryRunner } from 'typeorm';

export class PerformanceIndexes1773256272000 implements MigrationInterface {
  name = 'PerformanceIndexes1773256272000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Task 1: Add Composite Indexes (PERF-01)

    // Composite indexes for common transaction queries
    await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_transactions_user_date" 
            ON "transactions" ("userId", "date")
        `);

    await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_transactions_account_date" 
            ON "transactions" ("accountId", "date")
        `);

    await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_transactions_user_type_date" 
            ON "transactions" ("userId", "type", "date")
        `);

    // Index on categoryId for transaction category lookups
    await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_transactions_categoryId" 
            ON "transactions" ("categoryId")
        `);

    // Index on accounts.userId
    await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_accounts_userId" 
            ON "accounts" ("userId")
        `);

    // Index on categories.userId
    await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_categories_userId" 
            ON "categories" ("userId")
        `);

    // Task 2: Add Foreign Key Indexes (PERF-02)

    // Budget indexes
    await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_budgets_userId" 
            ON "budgets" ("userId")
        `);

    await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_budgets_categoryId" 
            ON "budgets" ("categoryId")
        `);

    // Group indexes
    await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_groups_createdBy" 
            ON "groups" ("createdBy")
        `);

    // Group member indexes
    await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_group_members_userId" 
            ON "group_members" ("userId")
        `);

    await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_group_members_groupId" 
            ON "group_members" ("groupId")
        `);

    // Investment index
    await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_investments_userId" 
            ON "investments" ("userId")
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes in reverse order

    // Investment indexes
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_investments_userId"`);

    // Group member indexes
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_group_members_groupId"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_group_members_userId"`);

    // Group indexes
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_groups_createdBy"`);

    // Budget indexes
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_budgets_categoryId"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_budgets_userId"`);

    // Category/Account indexes
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_categories_userId"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_accounts_userId"`);

    // Transaction indexes
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_transactions_categoryId"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_transactions_user_type_date"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_transactions_account_date"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_transactions_user_date"`);
  }
}
