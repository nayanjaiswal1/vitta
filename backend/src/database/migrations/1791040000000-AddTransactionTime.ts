import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * The time of day a transaction happened, when the source prints one (UPI/card statements do).
 * Separate from `date` so every date-only query, index and lock check stays as it is.
 */
export class AddTransactionTime1791040000000 implements MigrationInterface {
  name = 'AddTransactionTime1791040000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "transactions" ADD COLUMN IF NOT EXISTS "time" time`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN IF EXISTS "time"`);
  }
}
