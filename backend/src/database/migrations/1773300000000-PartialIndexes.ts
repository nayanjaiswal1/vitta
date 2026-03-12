import { MigrationInterface, QueryRunner } from 'typeorm';

// Disable transaction wrapping for this migration since it uses CREATE INDEX CONCURRENTLY
export class PartialIndexes1773300000000 implements MigrationInterface {
  name = 'PartialIndexes1773300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Task 1: Add Partial Indexes (PERF-03)

    // Partial index for active transactions by userId and date (only non-deleted)
    await queryRunner.query(`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_transactions_active 
      ON transactions (user_id, date) 
      WHERE is_deleted = false
    `);

    // Partial index for active transactions by accountId and date (only non-deleted)
    await queryRunner.query(`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_transactions_active_account 
      ON transactions (account_id, date) 
      WHERE is_deleted = false
    `);

    // Partial index for active categories (not archived)
    await queryRunner.query(`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_categories_active 
      ON categories (user_id) 
      WHERE is_archived = false
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_transactions_active`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_transactions_active_account`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_categories_active`);
  }
}
