import { MigrationInterface, QueryRunner } from 'typeorm';

export class TransactionReviewFields1772904000000 implements MigrationInterface {
  name = 'TransactionReviewFields1772904000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum types
    await queryRunner.query(`
            DO $$ BEGIN
                CREATE TYPE "transaction_status" AS ENUM ('draft', 'pending_review', 'confirmed', 'settled', 'cancelled');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);

    await queryRunner.query(`
            DO $$ BEGIN
                CREATE TYPE "transaction_scope" AS ENUM ('personal', 'shared', 'group', 'family', 'lend', 'borrow');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);

    await queryRunner.query(`
            DO $$ BEGIN
                CREATE TYPE "transaction_direction" AS ENUM ('income', 'expense', 'transfer');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);

    await queryRunner.query(`
            DO $$ BEGIN
                CREATE TYPE "payment_mode" AS ENUM ('cash', 'card', 'bank_transfer', 'check', 'digital_wallet', 'other');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);

    // Add columns to transactions table
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD COLUMN IF NOT EXISTS "reviewRequired" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD COLUMN IF NOT EXISTS "reviewNotes" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD COLUMN IF NOT EXISTS "status" "transaction_status" NOT NULL DEFAULT 'confirmed'`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD COLUMN IF NOT EXISTS "scope" "transaction_scope" NOT NULL DEFAULT 'personal'`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD COLUMN IF NOT EXISTS "direction" "transaction_direction" NOT NULL DEFAULT 'expense'`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD COLUMN IF NOT EXISTS "paymentMode" "payment_mode" NOT NULL DEFAULT 'other'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove columns
    await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN IF EXISTS "paymentMode"`);
    await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN IF EXISTS "direction"`);
    await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN IF EXISTS "scope"`);
    await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN IF EXISTS "status"`);
    await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN IF EXISTS "reviewNotes"`);
    await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN IF EXISTS "reviewRequired"`);

    // Drop enum types
    await queryRunner.query(`DROP TYPE IF EXISTS "payment_mode"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "transaction_direction"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "transaction_scope"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "transaction_status"`);
  }
}
