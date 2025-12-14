import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPerformanceIndexes1734194000000 implements MigrationInterface {
  name = 'AddPerformanceIndexes1734194000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add index on transactions(userId, date DESC) for efficient date range queries
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_transactions_userId_date"
      ON "transactions" ("userId", "date" DESC)
    `);

    // Add index on transactions(categoryId) for category aggregations
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_transactions_categoryId"
      ON "transactions" ("categoryId")
      WHERE "categoryId" IS NOT NULL
    `);

    // Add index on budgets(userId, startDate, endDate) for budget queries
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_budgets_userId_dates"
      ON "budgets" ("userId", "startDate", "endDate")
    `);

    // Add index on users(passwordResetExpiry) for password reset token queries
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_users_passwordResetExpiry"
      ON "users" ("passwordResetExpiry")
      WHERE "passwordResetExpiry" IS NOT NULL
    `);

    // Add index on transactions(type) for filtering by transaction type
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_transactions_type"
      ON "transactions" ("type")
    `);

    // Add index on budgets(type) for filtering by budget type
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_budgets_type"
      ON "budgets" ("type")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes in reverse order
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_budgets_type"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_transactions_type"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_users_passwordResetExpiry"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_budgets_userId_dates"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_transactions_categoryId"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_transactions_userId_date"`);
  }
}
