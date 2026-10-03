import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * A "settlement" transaction is money paid to (positive) or received from (negative) a person and
 * settled in their group: it moves the account balance but is never spending or income, so every
 * report that sums expense/income skips it. The check compares `type::text` because a new enum
 * value can't be used in the transaction that adds it.
 */
export class AddSettlementTransactionType1791030000000 implements MigrationInterface {
  name = 'AddSettlementTransactionType1791030000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."transaction_type" ADD VALUE IF NOT EXISTS 'settlement'`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT IF EXISTS "ck_transactions__r5tp37"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "ck_transactions__3uv67y" CHECK ("amount" >= 0 OR "type"::text IN ('expense', 'settlement'))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Postgres can't drop an enum value; settlements become expenses so the old check holds.
    await queryRunner.query(`ALTER TABLE "transactions" DROP CONSTRAINT "ck_transactions__3uv67y"`);
    await queryRunner.query(
      `UPDATE "transactions" SET "type" = 'expense' WHERE "type"::text = 'settlement'`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "ck_transactions__r5tp37" CHECK ("amount" >= 0 OR "type" = 'expense')`,
    );
  }
}
